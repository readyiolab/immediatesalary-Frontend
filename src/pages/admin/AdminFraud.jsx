import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { adminAPI } from '@/lib/api';
import { cn } from '@/lib/utils';
import { applicationDetailPath } from '@/utils/applicationRef';
import { isRequestCancelled } from '@/lib/api/isRequestCancelled';
import {
  explainBand,
  explainDecision,
  explainReasonCodes,
  formatApplicationStatus,
} from '@/lib/utils/fraudPlainLanguage';

function parseJson(value, fallback) {
  if (value == null) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function bandClass(band) {
  const b = String(band || '').toUpperCase();
  if (b === 'CONFIRMED' || b === 'HIGH') return 'bg-rose-50 text-rose-800 border-rose-200';
  if (b === 'MEDIUM') return 'bg-amber-50 text-amber-900 border-amber-200';
  return 'bg-slate-50 text-slate-700 border-slate-200';
}

export default function AdminFraud() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminAPI.listFraudAssessments({ limit: 100, offset: 0 });
      if (res?.status === 1) setItems(res.data?.items || []);
      else setItems([]);
    } catch (err) {
      if (!isRequestCancelled(err)) setError(err?.message || 'Could not load the fraud queue');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-slate-900 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-rose-600" />
            Fraud review
          </h1>
          <p className="text-sm text-slate-500 mt-1">Cases waiting for a fraud decision</p>
        </div>
        <Button type="button" variant="outline" size="sm" className="h-9 gap-1.5" onClick={load} disabled={loading}>
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription className="text-sm">{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 font-semibold">LAN</th>
                <th className="px-3 py-2 font-semibold">Customer</th>
                <th className="px-3 py-2 font-semibold">Applied</th>
                <th className="px-3 py-2 font-semibold">Score</th>
                <th className="px-3 py-2 font-semibold">Risk</th>
                <th className="px-3 py-2 font-semibold">Why flagged</th>
                <th className="px-3 py-2 font-semibold">Status</th>
                <th className="px-3 py-2 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-slate-500">
                    <Spinner className="inline size-5 mr-2" /> Loading…
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-slate-500">
                    No cases waiting for a fraud decision
                  </td>
                </tr>
              ) : (
                items.map((row) => {
                  const codes = parseJson(row.reason_codes, []);
                  const details = parseJson(row.details, {});
                  const matchCount = Array.isArray(details.matchingLans) ? details.matchingLans.length : 0;
                  const bandInfo = explainBand(row.band);
                  const plainFlags = explainReasonCodes(Array.isArray(codes) ? codes : []).slice(0, 3);
                  const flagsTitle = plainFlags.join(' · ');
                  return (
                    <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50/80">
                      <td className="px-3 py-2 font-mono text-[11px]">{row.lead_id || row.loan_application_id || '—'}</td>
                      <td className="px-3 py-2">
                        <div className="font-medium text-slate-900">{row.customer_name || '—'}</div>
                        <div className="text-[10px] text-slate-500">{row.customer_code || row.customer_mobile || ''}</div>
                      </td>
                      <td className="px-3 py-2 tabular-nums text-slate-600">
                        {row.submitted_at ? String(row.submitted_at).slice(0, 16).replace('T', ' ') : '—'}
                      </td>
                      <td className="px-3 py-2 font-semibold tabular-nums">{row.risk_score}</td>
                      <td className="px-3 py-2">
                        <Badge variant="outline" className={cn('text-[10px] font-medium', bandClass(row.band))}>
                          {bandInfo.title}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 max-w-[260px]">
                        <div className="truncate" title={flagsTitle}>
                          {plainFlags.length ? plainFlags.join(' · ') : '—'}
                        </div>
                        {matchCount > 0 ? (
                          <div className="text-[10px] text-rose-700 font-semibold">
                            {matchCount} other loan{matchCount === 1 ? '' : 's'} share details
                          </div>
                        ) : null}
                      </td>
                      <td className="px-3 py-2">
                        {formatApplicationStatus(row.application_status)}
                        <div className="text-[10px] text-slate-500">{explainDecision(row.decision)}</div>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px]"
                          onClick={() => {
                            const ref = row.lead_id || row.loan_application_id;
                            if (ref) navigate(`${applicationDetailPath(ref)}?tab=fraud`);
                          }}
                        >
                          Open
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
