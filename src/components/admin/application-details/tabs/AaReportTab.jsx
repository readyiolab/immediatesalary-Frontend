import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Landmark,
  RefreshCw,
  ExternalLink,
  Copy,
  Sparkles,
  AlertTriangle,
  Download,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useApplicationContext } from '../context/ApplicationContext';
import { adminAPI } from '@/lib/api/admin';
import { buildCustomerAaConsentMessage } from '@/lib/utils/applicationNextStep';
import { canExportAaBankExcel, downloadAaBankExcel } from '@/lib/utils/aaBankExcelExport';
import { aaStatusDisplay } from '@/lib/utils/aaStatusDisplay';
import { cn } from '@/lib/utils';

function formatTime(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function inr(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '—';
  return `₹${n.toLocaleString('en-IN')}`;
}

/** Bank IFSC / short codes must never appear as UPI. */
function isBankCodeToken(vpa) {
  const s = String(vpa || '').trim();
  if (!s || s.includes('@')) return false;
  if (/^[A-Z]{4}(?:0[A-Z0-9]{3,})?$/i.test(s)) return true;
  if (s.length <= 4 && /^[A-Za-z]+$/.test(s)) return true;
  return false;
}

/** Display-only: mobile, real VPA (@…), or — */
function formatUpiLabel(e) {
  const mobile = String(e?.payee_mobile || '').trim();
  if (mobile) return mobile;
  const vpa = String(e?.payee_vpa || '').trim();
  if (!vpa || isBankCodeToken(vpa)) return '';
  if (vpa.includes('@') || e?.vpa_type === 'MASKED' || e?.vpa_type === 'BUSINESS_HANDLE') {
    return vpa;
  }
  return '';
}

function upiTypeHint(vpaType) {
  if (vpaType === 'MOBILE_BASED') return 'Mobile UPI';
  if (vpaType === 'MASKED') return 'Masked UPI';
  if (vpaType === 'BUSINESS_HANDLE') return 'Business UPI';
  return '';
}

export default function AaReportTab({ onOpenCreditCheck }) {
  const {
    loanApp,
    applicationId,
    admin,
    userData,
    setMessage,
    aaStatus,
    setAaStatus,
    bankReport,
    setBankReport,
    bankReportLoading,
    bankReportError,
    fetchBankReport,
  } = useApplicationContext();
  const applicationRef = loanApp?.application_number || applicationId;
  const customerName =
    userData?.profile?.full_name || userData?.full_name || loanApp?.full_name || '';

  const [loading, setLoading] = useState(!aaStatus && !bankReport && bankReportLoading);
  const [error, setError] = useState(bankReportError || '');
  const [linkCopied, setLinkCopied] = useState(false);
  const [msgCopied, setMsgCopied] = useState(false);
  const [initiating, setInitiating] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [loanEventFilter, setLoanEventFilter] = useState('all'); // all | received | paid | bounces
  const [vpaTypeFilter, setVpaTypeFilter] = useState('all'); // all | BUSINESS_HANDLE | MASKED | MOBILE_BASED
  const [loanSearch, setLoanSearch] = useState('');
  const [showAllLenders, setShowAllLenders] = useState(false);
  const [bankDetailTab, setBankDetailTab] = useState(null); // null → pick default from data
  const pollRef = useRef(null);

  const load = useCallback(async (force = false) => {
    if (!applicationRef) return null;
    if (!force && (aaStatus || bankReport)) {
      setLoading(false);
      return { aaStatus, bankReport };
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetchBankReport?.({ force });
      return res;
    } catch (err) {
      setError(err?.message || 'Failed to load AA / bank report');
      return null;
    } finally {
      setLoading(false);
    }
  }, [applicationRef, aaStatus, bankReport, fetchBankReport]);

  useEffect(() => {
    if (!aaStatus && !bankReport) {
      load(false);
    } else {
      setLoading(false);
    }
  }, [load, aaStatus, bankReport]);

  const aaDisplay = aaStatusDisplay(aaStatus);

  // Poll only while tab mounted and the customer / Digitap still has work to do
  useEffect(() => {
    const status = String(aaStatus?.status || '');
    const shouldPoll = aaDisplay.poll && status !== 'not_initiated' && Boolean(aaStatus?.aaLive !== false);

    if (!shouldPoll) {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
      return undefined;
    }

    pollRef.current = setInterval(async () => {
      try {
        const res = await adminAPI.getCreditDecisionAaStatus(applicationRef);
        if (res?.status === 1) {
          setAaStatus(res.data);
          if (!aaStatusDisplay(res.data).poll) {
            const bankRes = await adminAPI
              .getCreditBankDataReport(applicationRef, { force: true })
              .catch(() => null);
            if (bankRes?.status === 1) setBankReport(bankRes.data);
          }
        }
      } catch {
        /* ignore poll errors */
      }
    }, 8000);

    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [aaDisplay.poll, aaStatus?.status, aaStatus?.reason, aaStatus?.aaLive, applicationRef]);

  const hostedUrl = aaStatus?.hostedUrl || null;
  const expiresAtMs = aaStatus?.expiresAt ? Date.parse(aaStatus.expiresAt) : null;
  const linkExpired = Number.isFinite(expiresAtMs) && expiresAtMs <= Date.now();
  const metrics = bankReport?.normalized || null;
  const mappingPending = Boolean(metrics?.mapping_pending) && !bankReport?.mappingReady;
  const mappingReady = Boolean(bankReport?.mappingReady || (metrics && !metrics.mapping_pending));
  const uiTables = metrics?.ui || null;
  const lenderAnalysis = metrics?.lender_analysis || null;
  const lenderSummary = lenderAnalysis?.summary || null;
  const plainSummary = Array.isArray(lenderAnalysis?.plain_summary) ? lenderAnalysis.plain_summary : [];
  const lendersWithDisbursal = Array.isArray(lenderAnalysis?.lenders_with_disbursal)
    ? lenderAnalysis.lenders_with_disbursal
    : Array.isArray(lenderAnalysis?.lenders)
      ? lenderAnalysis.lenders.filter((l) => (l.disbursals || 0) > 0 || (l.disbursed || 0) > 0)
      : [];
  const repaymentsOnly = Array.isArray(lenderAnalysis?.repayments_only)
    ? lenderAnalysis.repayments_only
    : [];
  const loanEvents = Array.isArray(lenderAnalysis?.loan_events) ? lenderAnalysis.loan_events : [];
  const vpaSummary = lenderAnalysis?.vpa_summary || null;
  const unresolvedLenders = Array.isArray(lenderAnalysis?.unresolved) ? lenderAnalysis.unresolved : [];
  const mandateRows = Array.isArray(lenderAnalysis?.mandates) ? lenderAnalysis.mandates : [];
  const loanSearchQ = String(loanSearch || '').trim().toLowerCase();
  const filteredLoanEvents = loanEvents.filter((e) => {
    if (loanEventFilter === 'received') {
      if (!(e.credit != null && e.credit > 0)) return false;
    } else if (loanEventFilter === 'paid') {
      if (!(e.debit != null && e.debit > 0 && e.event !== 'ECS_RETURN_CHARGE')) return false;
    } else if (loanEventFilter === 'bounces') {
      if (!(e.event === 'ECS_RETURN_CHARGE' || e.event === 'ENACH_DEBIT_UNRESOLVED')) return false;
    }
    if (loanSearchQ) {
      const hay = `${e.what || ''} ${e.lender || ''} ${e.payee_vpa || ''} ${e.payee_mobile || ''}`.toLowerCase();
      if (!hay.includes(loanSearchQ)) return false;
    }
    return true;
  });
  const lendersSortedByRepaid = [...lendersWithDisbursal].sort(
    (a, b) => Number(b.repaid || 0) - Number(a.repaid || 0)
  );
  const visibleLenders = showAllLenders
    ? lendersSortedByRepaid
    : lendersSortedByRepaid.slice(0, 15);
  const topPaidTo = [...lendersWithDisbursal, ...repaymentsOnly]
    .filter((l) => Number(l.repaid || 0) > 0)
    .sort((a, b) => Number(b.repaid || 0) - Number(a.repaid || 0))
    .slice(0, 5);
  const hasLenderAnalysis = Boolean(lenderSummary);
  const activeBankTab =
    bankDetailTab || 'transactions';
  const upiOnlyEvents = loanEvents.filter(
    (e) => e.vpa_type && e.vpa_type !== 'NONE' && formatUpiLabel(e)
  );
  const filteredUpiEvents = upiOnlyEvents.filter((e) => {
    if (vpaTypeFilter !== 'all' && e.vpa_type !== vpaTypeFilter) return false;
    if (loanSearchQ) {
      const hay = `${e.what || ''} ${e.lender || ''} ${e.payee_vpa || ''} ${e.payee_mobile || ''}`.toLowerCase();
      if (!hay.includes(loanSearchQ)) return false;
    }
    return true;
  });
  const bankTabs = [
    {
      id: 'transactions',
      label: 'Active',
      count: uiTables?.recent_transactions?.length || 0,
      show: Boolean(mappingReady || uiTables?.recent_transactions?.length),
    },
    {
      id: 'loan_activity',
      label: 'Loan activity',
      count: loanEvents.length,
      show: hasLenderAnalysis,
    },
    {
      id: 'lenders',
      label: 'Lenders',
      count: lendersWithDisbursal.length,
      show: hasLenderAnalysis,
    },
    {
      id: 'upi',
      label: 'UPI / VPA',
      count: upiOnlyEvents.length,
      show: hasLenderAnalysis,
    },
  ].filter((t) => t.show);
  const reportReady =
    Boolean(aaStatus?.reportReady) ||
    String(aaStatus?.status || '') === 'report_ready' ||
    Boolean(bankReport?.available);
  // Show shareable link whenever we have a live hosted URL (including fresh links after a prior report).
  const showCustomerBankLink = Boolean(hostedUrl) && !linkExpired;
  const aaConfigData = aaStatus?.aaConfig;
  const aaKnown = Boolean(aaStatus);
  const aaLive = aaKnown ? Boolean(aaConfigData?.live ?? aaStatus?.aaLive !== false) : null;
  // Always allow generating a fresh AA link when Digitap AA is live (prior report is retained until new success).
  const canGenerateAaLink = Boolean(aaLive);
  const handleCheckStatusNow = async () => {
    setCheckingStatus(true);
    try {
      await load(true);
    } finally {
      setCheckingStatus(false);
    }
  };
  const aaDisabledReasons = aaConfigData?.reasons || [];
  const isSuperAdmin = String(admin?.role_code || admin?.role || '').toLowerCase() === 'super_admin';
  const handleInitiateAa = async (forceNew = false) => {
    if (!applicationRef || !aaLive) return;
    setInitiating(true);
    setError('');
    try {
      const res = await adminAPI.initiateAaConsent(applicationRef, { forceNew: forceNew === true });
      if (res?.status === 1) {
        const url = res.data?.hostedUrl;
        setMessage?.(
          url
            ? 'Digitap bank consent link is ready — share it with the customer.'
            : 'Bank consent started — refresh if the link does not appear.'
        );
        if (url) {
          setAaStatus((prev) => ({
            ...(prev || {}),
            status: 'pending',
            reason: 'not_started',
            linkExpired: false,
            reportReady: false,
            hostedUrl: url,
            aaLive: true,
            consentId: res.data?.aaConsentId || prev?.consentId,
          }));
        }
        await load();
        onOpenCreditCheck?.();
      } else {
        setError(res?.message || 'Failed to start bank consent');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to start bank consent');
    } finally {
      setInitiating(false);
    }
  };

  const copyLink = async () => {
    if (!hostedUrl) return;
    try {
      await navigator.clipboard.writeText(hostedUrl);
      setLinkCopied(true);
      setMessage?.('Secure bank link copied.');
      setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      setMessage?.('Could not copy link.');
    }
  };

  const copyMessage = async () => {
    const text = buildCustomerAaConsentMessage(customerName, hostedUrl);
    try {
      await navigator.clipboard.writeText(text);
      setMsgCopied(true);
      setMessage?.('Message copied — paste in WhatsApp or SMS.');
      setTimeout(() => setMsgCopied(false), 2500);
    } catch {
      setMessage?.('Could not copy message.');
    }
  };

  const handleDownloadExcel = async () => {
    if (!canExportAaBankExcel(bankReport)) return;
    setExportingExcel(true);
    try {
      const fileName = await downloadAaBankExcel({
        bankReport,
        meta: {
          leadId: loanApp?.lead_id || applicationRef,
          applicationRef,
          customerName,
          customerCode: userData?.customer_code || userData?.profile?.customer_code,
        },
      });
      setMessage?.(`Downloaded ${fileName}`);
    } catch (err) {
      setError(err?.message || 'Failed to export Excel');
    } finally {
      setExportingExcel(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center bg-white rounded-lg border border-slate-200">
        <Spinner size="lg" variant="primary" />
        <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-4">Loading AA / Bank Data…</p>
      </div>
    );
  }

  const notInitiated = !aaStatus || aaStatus.status === 'not_initiated';

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-white rounded-lg border border-slate-100 shadow-sm">
            <Landmark className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div>
            <h3 className="text-xs font-medium text-slate-800 uppercase tracking-widest leading-none">
              AA / Bank Data
            </h3>
            <p className="text-[10px] text-slate-500 mt-1">
              Digitap Account Aggregator consent status and bank report.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs rounded-lg"
            onClick={() => {
              load(true);
            }}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs rounded-lg"
            disabled={!canExportAaBankExcel(bankReport) || exportingExcel}
            onClick={handleDownloadExcel}
          >
            {exportingExcel ? (
              <Spinner className="w-3.5 h-3.5 mr-1.5" />
            ) : (
              <Download className="w-3.5 h-3.5 mr-1.5" />
            )}
            Download Excel
          </Button>
          {onOpenCreditCheck && (
            <Button size="sm" className="h-8 text-xs rounded-lg" onClick={onOpenCreditCheck}>
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Open credit check
            </Button>
          )}
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="rounded-lg">
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}

      {!aaKnown ? null : !aaLive && aaDisabledReasons.length > 0 ? (
        <Alert className="rounded-lg border-amber-200 bg-amber-50 text-amber-950">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-xs space-y-2">
            <p className="font-semibold">Account Aggregator is disabled on the server</p>
            <p>
              Credit check will run CRIF only until Bank Data keys are configured. There is no separate
              Initiate AA button — bank consent starts automatically when you run credit check and AA is live.
            </p>
            <ul className="list-disc list-inside space-y-0.5 text-[11px]">
              {aaDisabledReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
            <p className="text-[11px] text-amber-900/80">
              On the server: set <code className="text-[10px]">AA_MOCK_MODE=false</code>, add{' '}
              <code className="text-[10px]">DIGITAP_BANK_CLIENT_NAME</code> and{' '}
              <code className="text-[10px]">DIGITAP_BANK_PUBLIC_KEY_BASE64</code>, then{' '}
              <code className="text-[10px]">pm2 restart fintech-api --update-env</code>.
            </p>
          </AlertDescription>
        </Alert>
      ) : null}

      {notInitiated ? (
        <div className="py-14 text-center bg-white rounded-lg border border-slate-200">
          <Landmark className="w-10 h-10 text-slate-200 mx-auto mb-4" />
          <p className="text-sm text-slate-600 font-medium">
            {aaLive === false ? 'AA not available (server config)' : 'AA not started yet'}
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            {aaLive === false
              ? 'Fix server .env and restart API before bank consent can start.'
              : 'Click Run credit check (start AA) below to call Digitap and get the bank consent link (independent of bureau-only credit check).'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {aaLive && (
              <Button
                className="h-9 text-xs rounded-lg"
                disabled={initiating}
                onClick={() => handleInitiateAa(false)}
              >
                {initiating ? (
                  <>
                    <Spinner className="w-3.5 h-3.5 mr-1.5" />
                    Starting…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                    Run credit check (start AA)
                  </>
                )}
              </Button>
            )}
            {onOpenCreditCheck && (
              <Button
                variant={aaLive ? 'outline' : 'default'}
                className="h-9 text-xs rounded-lg"
                onClick={onOpenCreditCheck}
              >
                Open credit check
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className={cn('rounded-lg border px-4 py-3 space-y-3', aaDisplay.toneClasses.box)}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', aaDisplay.toneClasses.dot)} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{aaDisplay.title}</p>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-medium',
                        aaDisplay.toneClasses.badge
                      )}
                    >
                      {aaDisplay.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed opacity-90">{aaDisplay.description}</p>
                  <p className="mt-1 text-[11px] opacity-70">
                    {aaDisplay.poll && 'Updates automatically every few seconds. '}
                    {formatTime(aaStatus?.lastCheckedAt)
                      ? `Last checked with Digitap ${formatTime(aaStatus.lastCheckedAt)}.`
                      : ''}
                    {aaDisplay.key === 'waiting' && formatTime(aaStatus?.expiresAt)
                      ? ` Link valid until ${formatTime(aaStatus.expiresAt)}.`
                      : ''}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {isSuperAdmin && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs bg-white"
                    disabled={checkingStatus}
                    onClick={handleCheckStatusNow}
                  >
                    {checkingStatus ? (
                      <Spinner className="w-3.5 h-3.5 mr-1.5" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    Check status now
                  </Button>
                )}
                {canGenerateAaLink && (
                  <Button
                    size="sm"
                    variant={aaDisplay.action === 'generate_link' ? 'default' : 'outline'}
                    className={cn('h-8 text-xs', aaDisplay.action !== 'generate_link' && 'bg-white')}
                    disabled={initiating}
                    onClick={() => {
                      if (reportReady) {
                        const ok = window.confirm(
                          'Generate a fresh Account Aggregator link? The existing bank statement report stays until the customer completes the new consent and a new report is fetched.'
                        );
                        if (!ok) return;
                      }
                      handleInitiateAa(true);
                    }}
                  >
                    {initiating ? (
                      <Spinner className="w-3.5 h-3.5 mr-1.5" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    {initiating ? 'Generating…' : 'Generate Fresh AA Link'}
                  </Button>
                )}
              </div>
            </div>

            {!aaStatus?.isLatestSession && aaStatus?.sessionCount > 1 && reportReady && (
              <p className="text-[11px] opacity-80">
                The customer completed an earlier bank link, so that report is used.
              </p>
            )}

            {isSuperAdmin && (
            <details className="group rounded-md border border-black/5 bg-white/70 text-[11px] text-slate-700">
              <summary className="cursor-pointer select-none px-3 py-1.5 font-medium text-slate-600">
                Technical details
              </summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 px-3 pb-2">
                <p>
                  Digitap status: <span className="font-mono">{aaStatus?.providerStatus || '—'}</span>
                </p>
                <p>
                  Digitap code: <span className="font-mono">{aaStatus?.providerCode || '—'}</span>
                </p>
                <p>
                  Internal status: <span className="font-mono">{aaStatus?.status || '—'}</span>
                </p>
                <p>
                  Request ID: <span className="font-mono break-all">{aaStatus?.requestId || '—'}</span>
                </p>
                <p>
                  Transaction ID: <span className="font-mono break-all">{aaStatus?.txnId || '—'}</span>
                </p>
                <p>Link created: {formatTime(aaStatus?.initiatedAt) || '—'}</p>
                <p>Callback received: {formatTime(aaStatus?.webhookReceivedAt) || '—'}</p>
                <p>Report fetched: {formatTime(aaStatus?.reportFetchedAt) || '—'}</p>
                {Array.isArray(aaStatus?.attempts) && aaStatus.attempts.length > 0 && (
                  <div className="sm:col-span-2 pt-1">
                    <p className="font-medium text-slate-600">Customer attempts (oldest first)</p>
                    <ul className="mt-0.5 space-y-0.5">
                      {aaStatus.attempts.map((a, i) => (
                        <li key={`${a.txnId || 'txn'}-${i}`} className="font-mono">
                          {a.status || '—'} / {a.code || '—'}
                          {a.message ? ` — ${a.message}` : ''}
                          {a.at ? ` (${formatTime(a.at)})` : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </details>
            )}
          </div>
          {showCustomerBankLink && (
            <div className="rounded-lg border-2 border-slate-300 bg-slate-50 overflow-hidden">
              <div className="px-4 py-2.5 border-b-2 border-slate-300 bg-slate-100/90">
                <h3 className="text-[12px] font-bold text-[#222222] tracking-wide uppercase">
                  Customer bank link
                </h3>
              </div>
              <div className="p-4 space-y-3">
                {hostedUrl ? (
                  <>
                    <p className="text-[11px] text-slate-600 break-all font-mono bg-white border border-slate-200 rounded-md p-2">
                      {hostedUrl}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() => window.open(hostedUrl, '_blank', 'noopener,noreferrer')}
                      >
                        <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                        Open secure bank link
                      </Button>
                      <Button size="sm" variant="outline" className="h-8 text-xs" onClick={copyLink}>
                        <Copy className="w-3.5 h-3.5 mr-1.5" />
                        {linkCopied ? 'Copied' : 'Copy link'}
                      </Button>
                      <Button size="sm" variant="outline" className="h-8 text-xs" onClick={copyMessage}>
                        <Copy className="w-3.5 h-3.5 mr-1.5" />
                        {msgCopied ? 'Copied' : 'Copy message for customer'}
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">
                    No active hosted URL. Open credit check to generate or resume the AA flow.
                  </p>
                )}
              </div>
            </div>
          )}

          {mappingPending && (
            <Alert className="rounded-lg border-amber-200 bg-amber-50">
              <AlertDescription className="text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                Bank report stored. Automatic underwriting mapping is pending
                (DIGITAP_BANK_REPORT_MAPPING_PENDING) — review manually.
              </AlertDescription>
            </Alert>
          )}

          {mappingReady && !mappingPending && (
            <Alert className="rounded-lg border-emerald-200 bg-emerald-50">
              <AlertDescription className="text-xs text-emerald-900 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  Bank report ready
                  {metrics?.source_shape ? ` (${metrics.source_shape})` : ''}.
                </span>
              </AlertDescription>
            </Alert>
          )}

          {(bankReport?.available || metrics) && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Avg balance', value: inr(metrics?.avg_balance ?? metrics?.avg_monthly_balance) },
                { label: 'Bounces', value: metrics?.bounce_count ?? '—' },
                { label: 'Neg. balance days', value: metrics?.negative_balance_days ?? '—' },
                {
                  label: 'Report fetched',
                  value: bankReport?.reportFetchedAt
                    ? String(bankReport.reportFetchedAt).slice(0, 19).replace('T', ' ')
                    : '—',
                },
              ].map((card) => (
                <div key={card.label} className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
                  <p className="text-[11px] text-slate-500">{card.label}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">{card.value}</p>
                </div>
              ))}
            </div>
          )}

          {uiTables?.accounts?.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="px-3 py-2 border-b border-slate-100 bg-slate-50">
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-slate-700">Accounts</h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-slate-500 border-b border-slate-100">
                      <th className="px-3 py-2 font-medium">Bank</th>
                      <th className="px-3 py-2 font-medium">Account</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 font-medium text-right">Balance</th>
                      <th className="px-3 py-2 font-medium">Opened</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {uiTables.accounts.map((a, i) => (
                      <tr key={`${a.bank}-${a.account_number}-${i}`} className="border-b border-slate-50">
                        <td className="px-3 py-2">{a.bank}</td>
                        <td className="px-3 py-2 font-mono">{a.account_number}</td>
                        <td className="px-3 py-2">{a.account_type}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{inr(a.current_balance)}</td>
                        <td className="px-3 py-2">{a.opening_date || '—'}</td>
                        <td className="px-3 py-2">{a.account_status || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {uiTables?.monthly?.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="px-3 py-2 border-b border-slate-100 bg-slate-50">
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-slate-700">
                  Monthly summary
                </h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-slate-500 border-b border-slate-100 bg-slate-50/80">
                      <th className="px-3 py-2 font-medium">Month</th>
                      <th className="px-3 py-2 font-medium text-right">Credits</th>
                      <th className="px-3 py-2 font-medium text-right">Debits</th>
                      <th className="px-3 py-2 font-medium text-right">Avg bal</th>
                      <th className="px-3 py-2 font-medium text-right">Net</th>
                    </tr>
                  </thead>
                  <tbody>
                    {uiTables.monthly.map((m) => (
                      <tr key={m.month} className="border-b border-slate-50 hover:bg-slate-50/50">
                        <td className="px-3 py-2 font-mono">{m.month}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-emerald-700">
                          {inr(m.total_credits)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-rose-700">
                          {inr(m.total_debits)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{inr(m.avg_balance)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{inr(m.net_cash_flow)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {bankTabs.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              {hasLenderAnalysis && (
                <div className="border-b border-slate-100">
                  {plainSummary.length > 0 && (
                    <ul className="px-3 py-2.5 space-y-1 bg-slate-50/40 border-b border-slate-100">
                      {plainSummary.map((line) => (
                        <li key={line} className="text-xs text-slate-700 leading-snug list-disc ml-4">
                          {line}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5 p-3">
                    {[
                      {
                        label: 'Lenders who sent money',
                        value: lendersWithDisbursal.length || lenderSummary.lenders_detected || '—',
                      },
                      { label: 'Money received', value: inr(lenderSummary.total_disbursed) },
                      { label: 'Money repaid', value: inr(lenderSummary.total_repaid) },
                      {
                        label: 'New loans (last 30 days)',
                        value: lenderSummary.distinct_lenders_disbursing_30d ?? '—',
                      },
                      {
                        label: 'Bounce charges',
                        value: lenderSummary.ecs_return_charges ?? '—',
                      },
                    ].map((card) => (
                      <div key={card.label} className="rounded-md border border-slate-100 bg-slate-50/60 p-2.5">
                        <p className="text-[10px] text-slate-500 leading-tight">{card.label}</p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">{card.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50/80 px-2 pt-2">
                {bankTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBankDetailTab(tab.id)}
                    className={cn(
                      'rounded-t-md px-3 py-2 text-[11px] font-semibold border border-b-0 transition-colors',
                      activeBankTab === tab.id
                        ? 'bg-white text-slate-900 border-slate-200 -mb-px'
                        : 'bg-transparent text-slate-500 border-transparent hover:text-slate-800'
                    )}
                  >
                    {tab.label}
                    {tab.count > 0 ? (
                      <span className="ml-1.5 tabular-nums text-slate-400 font-normal">({tab.count})</span>
                    ) : null}
                  </button>
                ))}
              </div>

              {activeBankTab === 'transactions' && (
                <div>
                  {uiTables?.recent_transactions?.length > 0 ? (
                    <div className="overflow-x-auto max-h-[28rem]">
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 bg-slate-50 z-10">
                          <tr className="text-left text-slate-500 border-b border-slate-100">
                            <th className="px-3 py-2 font-medium">Date</th>
                            <th className="px-3 py-2 font-medium">Narration</th>
                            <th className="px-3 py-2 font-medium text-right">Credit</th>
                            <th className="px-3 py-2 font-medium text-right">Debit</th>
                            <th className="px-3 py-2 font-medium text-right">Balance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {uiTables.recent_transactions.map((t, i) => {
                            const amt = Number(t.amount);
                            const credit = Number.isFinite(amt) && amt > 0 ? amt : null;
                            const debit = Number.isFinite(amt) && amt < 0 ? Math.abs(amt) : null;
                            return (
                              <tr
                                key={`${t.date}-${t.amount}-${i}`}
                                className="border-b border-slate-50 hover:bg-slate-50/40"
                              >
                                <td className="px-3 py-1.5 whitespace-nowrap font-mono text-[11px]">
                                  {t.date || '—'}
                                </td>
                                <td className="px-3 py-1.5 text-slate-600 max-w-[280px] truncate" title={t.narration}>
                                  {t.narration || '—'}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums text-emerald-700">
                                  {credit != null ? inr(credit) : '—'}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums text-rose-700">
                                  {debit != null ? inr(debit) : '—'}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums">{inr(t.balance)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="px-3 py-4 text-xs text-slate-500">No transactions in mapped report.</p>
                  )}
                </div>
              )}

              {activeBankTab === 'loan_activity' && (
                <div>
                  <div className="px-3 py-2 space-y-2 bg-slate-50/80 border-b border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] text-slate-600">Dated loan credits, repayments and bounces</p>
                      <input
                        type="search"
                        value={loanSearch}
                        onChange={(ev) => setLoanSearch(ev.target.value)}
                        placeholder="Search lender, UPI, mobile…"
                        className="h-7 w-full sm:w-56 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                      />
                    </div>
                    {topPaidTo.length > 0 && (
                      <p className="text-[11px] text-slate-700 leading-snug">
                        <span className="font-semibold text-slate-800">Most paid to: </span>
                        {topPaidTo.map((l, idx) => (
                          <span key={l.lender}>
                            {idx > 0 ? ' · ' : ''}
                            {l.lender} {inr(l.repaid)}
                            <span className="text-slate-400">
                              {' '}
                              ({l.repayments ?? 0})
                            </span>
                          </span>
                        ))}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1">
                      {[
                        { id: 'all', label: 'All' },
                        { id: 'received', label: 'Received' },
                        { id: 'paid', label: 'Paid' },
                        { id: 'bounces', label: 'Bounces' },
                      ].map((chip) => (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => setLoanEventFilter(chip.id)}
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[10px] font-medium border transition-colors',
                            loanEventFilter === chip.id
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          )}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="overflow-x-auto max-h-[22rem]">
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-slate-50 z-10">
                        <tr className="text-left text-slate-500 border-b border-slate-100">
                          <th className="px-3 py-2 font-medium">Date</th>
                          <th className="px-3 py-2 font-medium">What happened</th>
                          <th className="px-3 py-2 font-medium">UPI / mobile</th>
                          <th className="px-3 py-2 font-medium text-right">Credit</th>
                          <th className="px-3 py-2 font-medium text-right">Debit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLoanEvents.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-3 py-4 text-slate-500">
                              No rows for this filter.
                            </td>
                          </tr>
                        ) : (
                          filteredLoanEvents.map((e, i) => {
                            const upiLabel = formatUpiLabel(e);
                            const upiHint = upiTypeHint(e.vpa_type);
                            return (
                              <tr
                                key={`${e.date}-${e.event}-${e.credit || e.debit}-${i}`}
                                className="border-b border-slate-50 hover:bg-slate-50/40"
                              >
                                <td className="px-3 py-1.5 whitespace-nowrap font-mono text-[11px]">
                                  {e.date || '—'}
                                </td>
                                <td className="px-3 py-1.5 text-slate-700 max-w-[300px]" title={e.what}>
                                  <span className="line-clamp-2">{e.what || '—'}</span>
                                </td>
                                <td
                                  className="px-3 py-1.5 text-slate-600 max-w-[160px] truncate font-mono text-[10px]"
                                  title={[upiLabel, upiHint].filter(Boolean).join(' · ') || undefined}
                                >
                                  {upiLabel || '—'}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums text-emerald-700">
                                  {e.credit != null ? inr(e.credit) : '—'}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums text-rose-700">
                                  {e.debit != null ? inr(e.debit) : '—'}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeBankTab === 'lenders' && (
                <div>
                  {lendersWithDisbursal.length > 0 ? (
                    <>
                      <div className="px-3 py-2 bg-slate-50/80 space-y-1.5 border-b border-slate-100">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] text-slate-600">
                            Lenders who sent money — sorted by amount paid
                          </p>
                          {lendersWithDisbursal.length > 15 && (
                            <button
                              type="button"
                              className="text-[11px] font-medium text-slate-600 underline-offset-2 hover:underline"
                              onClick={() => setShowAllLenders((v) => !v)}
                            >
                              {showAllLenders
                                ? 'Show top 15'
                                : `Show all (${lendersWithDisbursal.length})`}
                            </button>
                          )}
                        </div>
                        {topPaidTo.length > 0 && (
                          <p className="text-[11px] text-slate-700 leading-snug">
                            <span className="font-semibold text-slate-800">Most paid to: </span>
                            {topPaidTo.map((l, idx) => (
                              <span key={l.lender}>
                                {idx > 0 ? ' · ' : ''}
                                {l.lender} {inr(l.repaid)}
                                <span className="text-slate-400">
                                  {' '}
                                  ({l.repayments ?? 0})
                                </span>
                              </span>
                            ))}
                          </p>
                        )}
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-left text-slate-500 border-b border-slate-100 bg-slate-50/50">
                              <th className="px-3 py-2 font-medium">Lender</th>
                              <th className="px-3 py-2 font-medium">Kind</th>
                              <th className="px-3 py-2 font-medium text-right">Times received</th>
                              <th className="px-3 py-2 font-medium text-right">Amount received</th>
                              <th className="px-3 py-2 font-medium text-right">Times paid</th>
                              <th className="px-3 py-2 font-medium text-right">Amount paid</th>
                              <th className="px-3 py-2 font-medium text-right">Still owed (approx)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {visibleLenders.map((l) => {
                              const vpas = (Array.isArray(l.vpas) ? l.vpas : []).filter(
                                (v) => v && !isBankCodeToken(v)
                              );
                              const vpaPreview = vpas.slice(0, 2).join(', ');
                              return (
                                <tr key={l.lender} className="border-b border-slate-50 hover:bg-slate-50/50">
                                  <td className="px-3 py-2">
                                    <p className="font-medium text-slate-800">{l.lender}</p>
                                    {vpas.length > 0 && (
                                      <p
                                        className="mt-0.5 text-[10px] font-mono text-slate-400 truncate max-w-[220px]"
                                        title={vpas.join(', ')}
                                      >
                                        UPI: {vpaPreview}
                                        {vpas.length > 2 ? ` +${vpas.length - 2}` : ''}
                                      </p>
                                    )}
                                  </td>
                                  <td className="px-3 py-2 text-slate-500">{l.type_label || l.type || '—'}</td>
                                  <td className="px-3 py-2 text-right tabular-nums">{l.disbursals ?? 0}</td>
                                  <td className="px-3 py-2 text-right tabular-nums text-emerald-700">
                                    {inr(l.disbursed)}
                                  </td>
                                  <td className="px-3 py-2 text-right tabular-nums">{l.repayments ?? 0}</td>
                                  <td className="px-3 py-2 text-right tabular-nums text-rose-700">
                                    {inr(l.repaid)}
                                  </td>
                                  <td className="px-3 py-2 text-right tabular-nums">{inr(l.net_position)}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <p className="px-3 py-4 text-xs text-slate-500">No lenders with clear loan credits.</p>
                  )}

                  {(unresolvedLenders.length > 0 || mandateRows.length > 0 || repaymentsOnly.length > 0) && (
                    <details className="border-t border-slate-100 group" open>
                      <summary className="cursor-pointer select-none px-3 py-2 text-[11px] font-semibold text-amber-800 bg-amber-50/40 hover:bg-amber-50/70">
                        Needs review
                        <span className="font-normal text-amber-700/80">
                          {' '}
                          — unclear names, auto-debits, card/bill pays only
                        </span>
                      </summary>
                      <div className="px-3 pb-3 space-y-3">
                        {unresolvedLenders.length > 0 && (
                          <div>
                            <p className="text-[11px] font-medium text-slate-700 mb-1">
                              Possible lenders (name not in our list)
                            </p>
                            <ul className="space-y-1">
                              {unresolvedLenders.slice(0, 12).map((u) => (
                                <li
                                  key={u.name}
                                  className="text-[11px] text-slate-600 flex flex-wrap gap-x-2"
                                >
                                  <span className="font-medium text-slate-800">{u.name}</span>
                                  <span>{u.count} time{u.count === 1 ? '' : 's'}</span>
                                  {u.credit > 0 && (
                                    <span className="text-emerald-700">Received {inr(u.credit)}</span>
                                  )}
                                  {u.debit > 0 && (
                                    <span className="text-rose-700">Paid {inr(u.debit)}</span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {mandateRows.length > 0 && (
                          <div>
                            <p className="text-[11px] font-medium text-slate-700 mb-1">
                              Auto-debits where lender is unclear
                            </p>
                            <ul className="space-y-1">
                              {mandateRows.map((m) => (
                                <li key={m.mandate || m.via} className="text-[11px] text-slate-600">
                                  {m.plain ||
                                    `Auto-debit via ${m.via || 'gateway'} — ${m.count} times, total ${inr(m.total)}`}
                                  <span className="text-slate-400">
                                    {' '}
                                    ({m.count}× · {inr(m.total)})
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {repaymentsOnly.length > 0 && (
                          <div>
                            <p className="text-[11px] font-medium text-slate-700 mb-1">
                              Payments with no matching loan credit in this statement
                            </p>
                            <ul className="space-y-0.5 max-h-40 overflow-y-auto">
                              {repaymentsOnly.slice(0, 20).map((l) => (
                                <li key={l.lender} className="text-[11px] text-slate-600 flex gap-x-2">
                                  <span className="font-medium text-slate-800">{l.lender}</span>
                                  <span className="text-slate-400">{l.type_label || l.type}</span>
                                  <span className="text-rose-700">Paid {inr(l.repaid)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </details>
                  )}
                </div>
              )}

              {activeBankTab === 'upi' && (
                <div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 p-3 border-b border-slate-100">
                    {[
                      { label: 'Business UPI handles', value: vpaSummary?.business ?? 0 },
                      { label: 'Masked UPI', value: vpaSummary?.masked ?? 0 },
                      { label: 'Mobile UPI', value: vpaSummary?.mobile ?? 0 },
                    ].map((card) => (
                      <div key={card.label} className="rounded-md border border-slate-100 bg-slate-50/60 p-2.5">
                        <p className="text-[10px] text-slate-500">{card.label}</p>
                        <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">{card.value}</p>
                      </div>
                    ))}
                  </div>
                  <div className="px-3 py-2 space-y-2 bg-slate-50/80 border-b border-slate-100">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] text-slate-600">Loan-related rows that include a UPI ID</p>
                      <input
                        type="search"
                        value={loanSearch}
                        onChange={(ev) => setLoanSearch(ev.target.value)}
                        placeholder="Search UPI, mobile, lender…"
                        className="h-7 w-full sm:w-56 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {[
                        { id: 'all', label: 'All UPI' },
                        { id: 'BUSINESS_HANDLE', label: 'Business' },
                        { id: 'MASKED', label: 'Masked' },
                        { id: 'MOBILE_BASED', label: 'Mobile' },
                      ].map((chip) => (
                        <button
                          key={`upi-tab-${chip.id}`}
                          type="button"
                          onClick={() => setVpaTypeFilter(chip.id)}
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[10px] font-medium border transition-colors',
                            vpaTypeFilter === chip.id
                              ? 'bg-indigo-700 text-white border-indigo-700'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          )}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="overflow-x-auto max-h-[22rem]">
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-slate-50 z-10">
                        <tr className="text-left text-slate-500 border-b border-slate-100">
                          <th className="px-3 py-2 font-medium">Date</th>
                          <th className="px-3 py-2 font-medium">What happened</th>
                          <th className="px-3 py-2 font-medium">UPI / mobile</th>
                          <th className="px-3 py-2 font-medium text-right">Credit</th>
                          <th className="px-3 py-2 font-medium text-right">Debit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUpiEvents.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-3 py-4 text-slate-500">
                              No UPI rows for this filter.
                            </td>
                          </tr>
                        ) : (
                          filteredUpiEvents.map((e, i) => {
                            const upiLabel = formatUpiLabel(e);
                            const upiHint = upiTypeHint(e.vpa_type);
                            return (
                              <tr
                                key={`upi-${e.date}-${e.event}-${i}`}
                                className="border-b border-slate-50 hover:bg-slate-50/40"
                              >
                                <td className="px-3 py-1.5 whitespace-nowrap font-mono text-[11px]">
                                  {e.date || '—'}
                                </td>
                                <td className="px-3 py-1.5 text-slate-700 max-w-[300px]" title={e.what}>
                                  <span className="line-clamp-2">{e.what || '—'}</span>
                                </td>
                                <td
                                  className="px-3 py-1.5 font-mono text-[10px] text-slate-600 truncate max-w-[180px]"
                                  title={[upiLabel, upiHint].filter(Boolean).join(' · ') || undefined}
                                >
                                  {upiLabel || '—'}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums text-emerald-700">
                                  {e.credit != null ? inr(e.credit) : '—'}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums text-rose-700">
                                  {e.debit != null ? inr(e.debit) : '—'}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}


          {!bankReport?.available && aaDisplay.key === 'processing' && (
            <p className="text-xs text-slate-500">
              Bank report not received yet — it will appear here automatically.
            </p>
          )}
        </>
      )}
    </div>
  );
}
