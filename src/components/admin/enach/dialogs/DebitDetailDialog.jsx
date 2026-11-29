import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Copy, Check, XCircle, CheckCircle2, Clock } from 'lucide-react';
import { useState } from 'react';
import { formatInr } from '@/components/admin/collections/shared/collectionUi';
import { DebitStatusBadge, MandateStatusBadge } from '../enachStatus';

function Row({ label, children }) {
  return (
    <div className="p-2.5 flex items-center justify-between gap-3 border-b border-slate-100 last:border-0">
      <span className="text-slate-500 font-medium shrink-0">{label}</span>
      <div className="text-right min-w-0">{children}</div>
    </div>
  );
}

export default function DebitDetailDialog({ open, onOpenChange, detailItem }) {
  const [copiedKey, setCopiedKey] = useState(null);
  if (!detailItem) return null;

  const copy = async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      /* ignore */
    }
  };

  const st = String(detailItem.status || '').toLowerCase();
  const isFailure = st === 'failure' || st === 'failed' || st === 'rejected';
  const isSuccess =
    !isFailure &&
    ['success', 'authorized', 'registered', 'active'].includes(st);
  const failureDesc =
    detailItem.response_meta?.description ||
    detailItem.reason ||
    detailItem.failure_reason ||
    detailItem.status_description ||
    '';
  const failureCode = detailItem.response_meta?.code || '';
  const isDebit =
    detailItem.presentment_date ||
    detailItem.pg_transaction_id ||
    detailItem.merchant_request_number;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-md border-slate-300 p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <DialogTitle className="text-sm">
            {isDebit ? 'Presentment summary' : 'Mandate summary'}
          </DialogTitle>
          <p className="text-[11px] text-slate-500 font-mono">
            {detailItem.id || detailItem.transaction_id || detailItem.merchant_request_number || '—'}
          </p>
        </DialogHeader>
        <div className="p-5 space-y-3 text-xs max-h-[70vh] overflow-y-auto">
          {isFailure ? (
            <div className="p-3 border border-rose-200 bg-rose-50 rounded-md space-y-1">
              <div className="flex items-center gap-1.5 text-rose-800 font-semibold">
                <XCircle className="w-4 h-4" />
                Failed at customer&apos;s bank
              </div>
              <div className="font-bold text-rose-700">{failureDesc || 'Rejected by bank'}</div>
              {failureCode && <div className="font-mono text-rose-600">Code: {failureCode}</div>}
            </div>
          ) : isSuccess ? (
            <div className="p-3 border border-emerald-200 bg-emerald-50 rounded-md">
              <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                Settled
              </div>
            </div>
          ) : (
            <div className="p-3 border border-amber-200 bg-amber-50 rounded-md">
              <div className="flex items-center gap-1.5 text-amber-800 font-semibold">
                <Clock className="w-4 h-4" />
                In clearing
              </div>
            </div>
          )}

          <div className="border border-slate-200 rounded-md bg-white">
            {(detailItem.amount || detailItem.mandate_amount) && (
              <Row label="Amount">
                <span className="tabular-nums text-base font-bold">
                  {formatInr(detailItem.amount || detailItem.mandate_amount)}
                </span>
              </Row>
            )}
            <Row label="Status">
              {isDebit ? (
                <DebitStatusBadge status={detailItem.status} />
              ) : (
                <MandateStatusBadge status={detailItem.status} />
              )}
            </Row>
            {(detailItem.presentment_date || detailItem.created_at) && (
              <Row label="Presentment date">
                {detailItem.presentment_date || String(detailItem.created_at).slice(0, 10)}
              </Row>
            )}
            {detailItem.bank_reference_number && (
              <Row label="Bank RRN">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 font-mono"
                  onClick={() => copy(detailItem.bank_reference_number, 'rrn')}
                >
                  {detailItem.bank_reference_number}
                  {copiedKey === 'rrn' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                </button>
              </Row>
            )}
            {(detailItem.umrn || detailItem.mandate?.umrn) && (
              <Row label="UMRN">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 font-mono"
                  onClick={() => copy(detailItem.umrn || detailItem.mandate?.umrn, 'umrn')}
                >
                  {detailItem.umrn || detailItem.mandate?.umrn}
                  {copiedKey === 'umrn' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                </button>
              </Row>
            )}
            {detailItem.customer_name && <Row label="Customer">{detailItem.customer_name}</Row>}
            {detailItem.merchant_request_number && (
              <Row label="Request no.">
                <span className="font-mono">{detailItem.merchant_request_number}</span>
              </Row>
            )}
          </div>
        </div>
        <DialogFooter className="px-5 py-3 border-t border-slate-200 bg-slate-50">
          <Button type="button" onClick={() => onOpenChange?.(false)} className="bg-slate-900 hover:bg-slate-800">
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
