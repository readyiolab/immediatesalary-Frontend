import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import {
  Upload,
  CheckCircle2,
  Copy,
  AlertCircle,
  X,
  Loader2,
  Shield,
  CreditCard,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { paymentAPI } from '@/lib/api/payment';

function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(window.Razorpay);
      return;
    }
    const existing = document.querySelector('script[data-razorpay-checkout]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Razorpay));
      existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay checkout')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpayCheckout = '1';
    script.onload = () => resolve(window.Razorpay);
    script.onerror = () => reject(new Error('Failed to load Razorpay checkout'));
    document.body.appendChild(script);
  });
}

/**
 * Customer payment modal:
 * - UPI QR + UTR screenshot (manual)
 * - Razorpay Pay Now (Checkout.js)
 * - Part payment (custom amount ≤ outstanding)
 */
export default function PaymentModal({
  isOpen,
  onClose,
  emi,
  companyInfo,
  onSubmit,
  loading,
  applicationId,
  outstandingAmount,
  onRazorpayPay,
  onEasebuzzPay,
  razorpayLoading,
  easebuzzLoading,
  onPaymentSuccess,
}) {
  const [utr, setUtr] = useState('');
  const [screenshot, setScreenshot] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [partAmount, setPartAmount] = useState('');
  const [checkoutUrl, setCheckoutUrl] = useState('');
  const [showManualUpi, setShowManualUpi] = useState(false);
  const [localBusy, setLocalBusy] = useState(false);

  const payHandler = onRazorpayPay || onEasebuzzPay;
  const pgLoading = razorpayLoading || easebuzzLoading;

  const upiId = companyInfo?.upiId || '';
  const amount = parseFloat(emi?.amount || 0);
  const maxOutstanding = Number.isFinite(Number(outstandingAmount)) ? Number(outstandingAmount) : amount;
  const canPayOnline = Boolean(
    payHandler && /^\d+$/.test(String(emi?.id || '')) &&
    !['PREPAY', 'SETTLEMENT'].includes(String(emi?.emiNumber || '').toUpperCase())
  );

  const upiString =
    emi?.upiString ||
    (upiId
      ? `upi://pay?pa=${upiId}&pn=${encodeURIComponent(companyInfo?.accountName || 'Immediate Salary')}&am=${amount.toFixed(2)}&cu=INR${emi?.upiReference ? `&tr=${emi.upiReference}` : ''}`
      : '');

  useEffect(() => {
    if (!isOpen) {
      setUtr('');
      setScreenshot(null);
      setError('');
      setCopied(false);
      setPartAmount('');
      setCheckoutUrl('');
      setShowManualUpi(false);
      setLocalBusy(false);
    }
  }, [isOpen]);

  const handleCopyRef = () => {
    if (!emi?.upiReference) return;
    navigator.clipboard.writeText(emi.upiReference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = () => {
    const utrClean = utr.replace(/\s/g, '');
    if (utrClean.length < 12) {
      setError('Enter the 12-digit UTR from your UPI app.');
      return;
    }
    if (!screenshot) {
      setError('Upload a screenshot of your successful payment.');
      return;
    }
    setError('');
    onSubmit({ emiId: emi.id, utr: utrClean, screenshot });
  };

  const openRazorpayCheckout = async (checkout) => {
    if (!checkout?.orderId || !checkout?.keyId) {
      throw new Error(checkout?.message || 'Could not start Razorpay payment.');
    }
    const Razorpay = await loadRazorpayScript();
    if (!Razorpay) throw new Error('Razorpay checkout failed to load.');

    return new Promise((resolve, reject) => {
      const rzp = new Razorpay({
        key: checkout.keyId,
        amount: checkout.amount,
        currency: checkout.currency || 'INR',
        name: 'Immediate Salary',
        description: emi?.title || 'Loan repayment',
        order_id: checkout.orderId,
        prefill: checkout.prefill || {},
        handler: async (response) => {
          try {
            const verifyRes = await paymentAPI.verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              txnid: checkout.txnid || checkout.receipt,
            });
            if (verifyRes?.status !== 1) {
              throw new Error(verifyRes?.message || 'Payment verification failed.');
            }
            onPaymentSuccess?.(verifyRes.data);
            resolve(verifyRes.data);
            onClose?.();
          } catch (err) {
            reject(err);
          }
        },
        modal: {
          ondismiss: () => reject(new Error('Payment cancelled.')),
        },
        theme: { color: '#1D2B44' },
      });
      rzp.on('payment.failed', (resp) => {
        reject(new Error(resp?.error?.description || 'Payment failed.'));
      });
      rzp.open();
    });
  };

  const handleFullPay = async () => {
    setError('');
    setLocalBusy(true);
    try {
      const result = await payHandler({ mode: 'full', repaymentId: emi.id });
      if (result?.orderId && result?.keyId) {
        await openRazorpayCheckout(result);
        return;
      }
      setError(result?.message || 'Could not start Razorpay checkout.');
    } catch (e) {
      setError(e.message || 'Could not start online payment.');
    } finally {
      setLocalBusy(false);
    }
  };

  const handlePartPay = async () => {
    setError('');
    const n = parseFloat(partAmount);
    if (!Number.isFinite(n) || n <= 0) {
      setError('Enter a valid part payment amount.');
      return;
    }
    if (n > maxOutstanding + 0.01) {
      setError(`Amount cannot exceed outstanding ₹${maxOutstanding.toLocaleString('en-IN')}.`);
      return;
    }
    setLocalBusy(true);
    try {
      const result = await payHandler({ mode: 'part', amount: n });
      if (result?.orderId && result?.keyId) {
        await openRazorpayCheckout(result);
        return;
      }
      setError(result?.message || 'Could not start Razorpay checkout.');
    } catch (e) {
      setError(e.message || 'Could not start online payment.');
    } finally {
      setLocalBusy(false);
    }
  };

  const paymentLabel =
    emi?.emiNumber === 'PREPAY'
      ? 'Early closure'
      : emi?.emiNumber === 'SETTLEMENT'
        ? 'Settlement payment'
        : emi?.title || 'Loan payment';

  const busy = loading || pgLoading || localBusy;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[420px] p-0 gap-0 overflow-hidden rounded-lg border-0 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="bg-[#1D2B44] px-5 py-4 text-white shrink-0">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium text-slate-300 uppercase tracking-wider">{paymentLabel}</p>
              <p className="text-3xl font-semibold tracking-tight mt-0.5">
                ₹{amount.toLocaleString('en-IN')}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-300"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {Boolean(Number(emi?.penaltyAmount) > 0 || emi?.isOverdue) && (
          <div className="bg-rose-50 border-b border-rose-200 px-5 py-3 text-xs text-rose-900 shrink-0">
            <div className="flex items-center justify-between font-semibold">
              <span className="flex items-center gap-1.5 text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                Overdue Late Fine ({emi?.daysOverdue || 0} {emi?.daysOverdue === 1 ? 'day' : 'days'} overdue)
              </span>
              <span className="text-rose-700 font-mono font-bold">
                +₹{Number(emi?.penaltyAmount || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between text-[11px] text-rose-700/90 pt-1 mt-1 border-t border-rose-200/60">
              <span>Base Instalment: ₹{Number(emi?.originalAmount || (amount - (emi?.penaltyAmount || 0))).toLocaleString('en-IN')}</span>
              <span className="font-semibold text-rose-900">Total Due: ₹{amount.toLocaleString('en-IN')}</span>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-slate-50/80">
          <div className="bg-white rounded-lg border border-slate-200/80 shadow-sm p-4 flex flex-col items-center">
            <p className="text-xs font-medium text-slate-500 mb-3">Scan with any UPI app</p>
            <div className="p-2 bg-white rounded-lg border border-slate-100">
              {upiString ? (
                <QRCodeSVG value={upiString} size={160} level="H" includeMargin />
              ) : (
                <div className="w-[160px] h-[160px] flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                </div>
              )}
            </div>
            {upiId && (
              <p className="text-[11px] text-slate-400 mt-2 font-mono">{upiId}</p>
            )}
            {(companyInfo?.accountName ||
              companyInfo?.bankName ||
              companyInfo?.accountNumber ||
              companyInfo?.ifscCode) && (
              <div className="w-full mt-3 pt-3 border-t border-slate-100 text-left space-y-1">
                <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">
                  Bank transfer (NEFT / IMPS)
                </p>
                {companyInfo?.accountName && (
                  <p className="text-xs text-slate-700">
                    <span className="text-slate-500">Account name: </span>
                    {companyInfo.accountName}
                  </p>
                )}
                {companyInfo?.bankName && (
                  <p className="text-xs text-slate-700">
                    <span className="text-slate-500">Bank: </span>
                    {companyInfo.bankName}
                    {companyInfo?.branchName ? ` · ${companyInfo.branchName}` : ''}
                  </p>
                )}
                {companyInfo?.accountNumber && (
                  <p className="text-xs text-slate-700 font-mono">
                    <span className="text-slate-500 font-sans">A/c no: </span>
                    {companyInfo.accountNumber}
                  </p>
                )}
                {companyInfo?.ifscCode && (
                  <p className="text-xs text-slate-700 font-mono">
                    <span className="text-slate-500 font-sans">IFSC: </span>
                    {companyInfo.ifscCode}
                  </p>
                )}
              </div>
            )}
          </div>

          {emi?.upiReference && (
            <div className="bg-amber-50 rounded-lg border border-amber-100 px-4 py-3">
              <p className="text-[11px] font-medium text-amber-900/80 mb-1.5">
                Add this reference in the payment note
              </p>
              <button
                type="button"
                onClick={handleCopyRef}
                className="w-full flex items-center justify-between gap-2 bg-white rounded-lg border border-amber-200/60 px-3 py-2"
              >
                <span className="font-mono text-sm font-semibold text-slate-900">{emi.upiReference}</span>
                {copied ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Copy className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </button>
            </div>
          )}

          <div className="bg-slate-50 rounded-lg border border-slate-200/80 shadow-sm p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <CreditCard className="w-4 h-4 text-slate-600" />
              EMI collection
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pay securely online with Razorpay, or use the UPI options below.
            </p>
          </div>

          {canPayOnline && (
            <div className="bg-white rounded-lg border border-slate-200/80 shadow-sm p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <CreditCard className="w-4 h-4 text-indigo-600" />
                Pay Now
              </div>
              <Button
                type="button"
                className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg"
                onClick={handleFullPay}
                disabled={busy}
              >
                {busy ? <Spinner className="w-4 h-4 mr-2 border-white" /> : null}
                Pay full · ₹{amount.toLocaleString('en-IN')}
                {Number(emi?.penaltyAmount) > 0 ? ' (Incl. Fine)' : ''}
              </Button>

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <Label className="text-xs font-medium text-slate-600">Or enter custom / part amount</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="1"
                    step="0.01"
                    max={maxOutstanding}
                    placeholder={`e.g. ₹${Math.min(1000, maxOutstanding)}`}
                    value={partAmount}
                    onChange={(e) => setPartAmount(e.target.value)}
                    className="h-10 text-sm border-slate-200"
                    inputMode="decimal"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="shrink-0 h-10 rounded-lg border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-medium"
                    onClick={handlePartPay}
                    disabled={busy || !partAmount || Number(partAmount) <= 0}
                  >
                    Pay Part
                  </Button>
                </div>
              </div>

              {checkoutUrl && (
                <div className="pt-2 flex flex-col items-center gap-2 border-t border-slate-100">
                  <p className="text-[11px] text-slate-500">Or scan to open checkout on another phone</p>
                  <QRCodeSVG value={checkoutUrl} size={120} level="M" includeMargin />
                </div>
              )}
            </div>
          )}

          <div className="bg-white rounded-lg border border-slate-200/80 shadow-sm overflow-hidden">
            <button
              type="button"
              className="w-full px-4 py-3 text-left text-xs font-semibold text-slate-600 hover:bg-slate-50 flex items-center justify-between"
              onClick={() => setShowManualUpi((v) => !v)}
            >
              Already paid via UPI? Submit UTR
              <span className="text-slate-400">{showManualUpi ? '−' : '+'}</span>
            </button>
            {showManualUpi && (
              <div className="px-4 pb-4 space-y-3 border-t border-slate-100 pt-3">
                <div>
                  <Label className="text-xs font-medium text-slate-600">UTR / transaction ID</Label>
                  <Input
                    placeholder="12-digit UTR number"
                    value={utr}
                    onChange={(e) => setUtr(e.target.value.replace(/\D/g, '').slice(0, 22))}
                    className="mt-1.5 h-10 font-mono text-sm border-slate-200"
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <Label className="text-xs font-medium text-slate-600">Payment receipt</Label>
                  <input
                    type="file"
                    id="payment-screenshot"
                    className="hidden"
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files?.[0]) setScreenshot(e.target.files[0]);
                    }}
                  />
                  {!screenshot ? (
                    <button
                      type="button"
                      onClick={() => document.getElementById('payment-screenshot')?.click()}
                      className="mt-1.5 w-full border border-dashed border-slate-200 rounded-lg py-3 flex items-center justify-center gap-2 text-xs font-medium text-slate-600 hover:border-slate-300 hover:bg-slate-50 transition-colors"
                    >
                      <Upload className="w-4 h-4 text-slate-400" />
                      Upload screenshot
                    </button>
                  ) : (
                    <div className="mt-1.5 flex items-center gap-3 border border-slate-200 rounded-lg p-2 bg-slate-50">
                      {screenshot.type.startsWith('image/') && (
                        <img
                          src={URL.createObjectURL(screenshot)}
                          alt="Receipt"
                          className="w-11 h-11 rounded-md object-cover border border-slate-200"
                        />
                      )}
                      <span className="text-xs text-slate-700 flex-1 truncate">{screenshot.name}</span>
                      <button type="button" onClick={() => setScreenshot(null)} className="text-slate-400 hover:text-red-500">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                <Button
                  className="w-full h-11 bg-[#1D2B44] hover:bg-[#152238] text-white font-semibold rounded-lg"
                  onClick={handleSubmit}
                  disabled={busy}
                >
                  {loading ? <Spinner className="w-4 h-4 mr-2 border-white" /> : null}
                  Confirm payment
                </Button>
                <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1">
                  <Shield className="w-3 h-3" />
                  Verified within 15–30 minutes
                </p>
              </div>
            )}
          </div>

          {error && (
            <p className="text-xs text-red-600 flex items-center gap-1.5 px-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {error}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
