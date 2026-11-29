import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { adminAPI } from '@/lib/api/admin';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Calendar, Play, RefreshCw, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { hasPermission } from '@/lib/permissionUtils';
import { normalizeAdminRole } from '@/config/adminNavigation';
import { formatInr } from '@/components/admin/collections/shared/collectionUi';
import { enachUi, kpiTone } from './enachUi';
import { PresentmentStatusBadge } from './enachStatus';
import PresentEnachDialog from './dialogs/PresentEnachDialog';
import CancelPresentmentDialog from './dialogs/CancelPresentmentDialog';
import { cn } from '@/lib/utils';

const RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: '3d', label: 'Next 3 days' },
  { value: '7d', label: 'Next 7 days' },
  { value: 'overdue', label: 'Overdue' },
];

export default function EnachCollectionDesk({
  onBanner,
  onPresentSuccess,
  registerRefresh,
  onSettingsLoaded,
}) {
  const { admin } = useAdminAuth();
  const roleKey = normalizeAdminRole(admin?.role_code || admin?.role);
  const isSuper = roleKey === 'super_admin' || roleKey === 'org_admin';
  const isCollectionDesk =
    roleKey === 'collection_manager' || roleKey === 'collection_executive';
  const canPresent =
    isSuper ||
    isCollectionDesk ||
    !admin?.has_custom_permissions ||
    hasPermission(admin?.permissionMap, 'payment.enach_present', 'can_edit') ||
    hasPermission(admin?.permissionMap, 'payment.enach', 'can_edit') ||
    hasPermission(admin?.permissionMap, 'payment.repayments', 'can_edit');

  const [summary, setSummary] = useState(null);
  const [calendar, setCalendar] = useState([]);
  const [duesRange, setDuesRange] = useState('today');
  const [duesQuery, setDuesQuery] = useState('');
  const [dues, setDues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [presentOpen, setPresentOpen] = useState(false);
  const [validation, setValidation] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [forceLocalVoid, setForceLocalVoid] = useState(true);
  const [confirmPast, setConfirmPast] = useState(false);

  const onSettingsRef = useRef(onSettingsLoaded);
  const registerRef = useRef(registerRefresh);
  useEffect(() => {
    onSettingsRef.current = onSettingsLoaded;
  }, [onSettingsLoaded]);
  useEffect(() => {
    registerRef.current = registerRefresh;
  }, [registerRefresh]);

  const notify = (type, text) => onBanner?.({ type, text });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const settled = await Promise.allSettled([
        adminAPI.getEnachCollectionSummary(),
        adminAPI.getEnachCollectionCalendar({}),
        adminAPI.getEnachCollectionDues({ range: duesRange, q: duesQuery || undefined }),
        adminAPI.getEnachCollectionAlerts({ status: 'open', limit: 20 }),
      ]);
      const val = (i) => (settled[i].status === 'fulfilled' ? settled[i].value : null);
      const errMsg = (i) =>
        settled[i].status === 'rejected'
          ? settled[i].reason?.response?.data?.message || settled[i].reason?.message
          : null;

      const summaryData = val(0)?.data || null;
      setSummary(summaryData);
      setCalendar(val(1)?.data?.days || []);
      setDues(val(2)?.data?.items || []);
      setAlerts(val(3)?.data?.alerts || []);
      onSettingsRef.current?.(summaryData?.settings || null);

      const firstErr = [0, 1, 2, 3].map(errMsg).find(Boolean);
      if (firstErr) notify('error', firstErr);
    } catch (err) {
      notify('error', err.response?.data?.message || err.message || 'Failed to load collection desk');
    } finally {
      setLoading(false);
    }
  }, [duesRange, duesQuery]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    registerRef.current?.(loadAll);
    return () => registerRef.current?.(null);
  }, [loadAll]);

  const selectedIds = useMemo(
    () => selected.map((r) => r.repayment_id || r.repaymentId),
    [selected]
  );

  const toggleRow = (row) => {
    const id = row.repayment_id;
    setSelected((prev) =>
      prev.some((x) => x.repayment_id === id)
        ? prev.filter((x) => x.repayment_id !== id)
        : [...prev, row]
    );
  };

  const openPresent = async () => {
    if (!canPresent) {
      notify('error', 'You do not have permission to present eNACH.');
      return;
    }
    if (!selectedIds.length) {
      notify('error', 'Select at least one EMI first.');
      return;
    }
    setPresentOpen(true);
    setValidation(null);
    try {
      const res = await adminAPI.validateEnachCollection({ repaymentIds: selectedIds });
      setValidation(res?.data || null);
    } catch (err) {
      notify('error', err.response?.data?.message || err.message || 'Validation failed');
      setPresentOpen(false);
    }
  };

  const confirmPresent = async () => {
    const eligibleIds = (validation?.results || [])
      .filter((r) => r.eligible)
      .map((r) => r.repaymentId);
    if (!eligibleIds.length) {
      notify('error', 'No eligible EMIs to present after validation.');
      return;
    }
    setSubmitting(true);
    try {
      const items = eligibleIds.map((id) => {
        const row = selected.find((s) => Number(s.repayment_id) === Number(id));
        return {
          repaymentId: id,
          applicationNo: row?.loan_account_number || row?.lead_id,
          customerName: row?.customer_name,
          amount: row?.debitAmount,
        };
      });
      const res = await adminAPI.bulkInitiateEasebuzzDebits({ items });
      notify(
        'success',
        res?.message ||
          `Presented ${res?.data?.success || 0} EMI(s). Provider acceptance is not bank success.`
      );
      setPresentOpen(false);
      setSelected([]);
      setValidation(null);
      onPresentSuccess?.();
      loadAll();
    } catch (err) {
      notify('error', err.response?.data?.message || err.message || 'Presentment failed');
    } finally {
      setSubmitting(false);
    }
  };

  const submitCancel = async () => {
    const pending = selected.filter(
      (r) =>
        r.presentmentStatus === 'pending_bank_confirmation' ||
        String(r.transaction_id || '').startsWith('EBDR')
    );
    if (!pending.length) {
      notify('error', 'Select rows with an open eNACH presentment to cancel.');
      return;
    }
    if (!cancelReason || cancelReason.trim().length < 5) {
      notify('error', 'Enter a cancel remark (at least 5 characters).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await adminAPI.bulkCancelEasebuzzDebits({
        repaymentIds: pending.map((r) => r.repayment_id),
        reason: cancelReason.trim(),
        forceLocalVoid,
        confirmPastPresentmentDate: confirmPast,
      });
      notify('success', res?.message || 'Cancel request processed');
      setCancelOpen(false);
      setCancelReason('');
      setSelected([]);
      onPresentSuccess?.();
      loadAll();
    } catch (err) {
      notify('error', err.response?.data?.message || err.message || 'Cancel failed');
    } finally {
      setSubmitting(false);
    }
  };

  const resolveAlert = async (alert, status) => {
    try {
      await adminAPI.updateEnachCollectionAlert(alert.id, {
        status,
        notes:
          status === 'resolved'
            ? `${alert.notes || ''}\nResolved in Collection Desk.`
            : alert.notes,
      });
      notify('success', `Alert marked ${status}.`);
      loadAll();
    } catch (err) {
      notify('error', err.response?.data?.message || err.message || 'Failed to update alert');
    }
  };

  const kpis = summary || {};
  const settings = kpis.settings || {};

  const kpiItems = [
    {
      key: 'today',
      label: 'Today due',
      value: kpis.todayDue?.count ?? '—',
      hint: kpis.todayDue ? formatInr(kpis.todayDue.amount) : null,
      tone: 'sky',
      onClick: () => setDuesRange('today'),
    },
    {
      key: 'tomorrow',
      label: 'Tomorrow',
      value: kpis.tomorrowDue?.count ?? '—',
      hint: kpis.tomorrowDue ? formatInr(kpis.tomorrowDue.amount) : null,
      tone: 'amber',
      onClick: () => setDuesRange('tomorrow'),
    },
    {
      key: '7d',
      label: 'Next 7 days',
      value: kpis.upcoming7Day?.count ?? '—',
      hint: kpis.upcoming7Day ? formatInr(kpis.upcoming7Day.amount) : null,
      tone: 'slate',
      onClick: () => setDuesRange('7d'),
    },
    {
      key: 'eligible',
      label: 'Eligible',
      value: kpis.eligibleForEnach?.count ?? '—',
      hint: kpis.eligibleForEnach ? formatInr(kpis.eligibleForEnach.amount) : null,
      tone: 'emerald',
    },
    {
      key: 'pending',
      label: 'In clearing',
      value: kpis.pendingBankConfirmation?.count ?? '—',
      tone: 'amber',
    },
    {
      key: 'failed',
      label: 'Failed',
      value: kpis.failedPresentments?.count ?? '—',
      tone: 'rose',
    },
  ];

  return (
    <div className={enachUi.page}>
      <div className={enachUi.kpiGrid}>
        {kpiItems.map((item) => {
          const tone = kpiTone[item.tone] || kpiTone.slate;
          const Comp = item.onClick ? 'button' : 'div';
          return (
            <Comp
              key={item.key}
              type={item.onClick ? 'button' : undefined}
              onClick={item.onClick}
              className={cn(enachUi.kpiCell, tone.cell, 'relative overflow-hidden')}
            >
              <span className={cn('absolute inset-x-0 top-0 h-1 rounded-t-xl', tone.accent)} />
              <p className={cn(enachUi.kpiLabel, tone.label)}>{item.label}</p>
              <p className={cn(enachUi.kpiValue, tone.value)}>{item.value}</p>
              {item.hint != null && (
                <p className={cn(enachUi.kpiHint, tone.hint)}>{item.hint}</p>
              )}
            </Comp>
          );
        })}
      </div>

      {alerts.length > 0 && (
        <Alert className="rounded-xl border-amber-200 bg-amber-50 text-amber-950 shadow-sm">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Duplicate payment alerts ({alerts.length})</AlertTitle>
          <AlertDescription>
            <div className="mt-3 space-y-2">
              {alerts.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border border-amber-100 bg-white/90 rounded-xl p-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-800">
                      {a.customer_name || 'Customer'} ·{' '}
                      {a.loan_account_number || a.lead_id || a.loan_application_id}
                    </div>
                    <div className="text-slate-600 mt-0.5">{a.notes}</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button type="button" size="sm" variant="outline" className="rounded-lg" onClick={() => resolveAlert(a, 'acknowledged')}>
                      Ack
                    </Button>
                    <Button type="button" size="sm" className="rounded-lg bg-amber-700 hover:bg-amber-800" onClick={() => resolveAlert(a, 'resolved')}>
                      Resolve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}

      <div className={enachUi.panel}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Calendar className="w-4 h-4 text-sky-600" />
            EMI due calendar
          </div>
          <Button type="button" variant="ghost" size="sm" className="h-8 text-xs rounded-lg" onClick={loadAll}>
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
            Refresh
          </Button>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-1">
          {(calendar || []).map((day) => (
            <button
              key={day.date}
              type="button"
              onClick={() => {
                setDuesQuery('');
                adminAPI
                  .getEnachCollectionDues({ date: day.date })
                  .then((res) => setDues(res?.data?.items || []))
                  .catch(() => {});
              }}
              className={enachUi.chip}
            >
              <div className="text-[11px] font-semibold text-sky-800">{day.date}</div>
              <div className="text-sm font-bold tabular-nums text-slate-900 mt-1">
                {day.customerCount} EMIs
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                {formatInr(day.pendingAmount)} pending
              </div>
            </button>
          ))}
          {!calendar?.length && !loading && (
            <div className="text-xs text-slate-500 py-2">No dues in the next 7 days.</div>
          )}
        </div>
      </div>

      <div className={enachUi.filterBar}>
        <div className={enachUi.segmentGroup}>
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setDuesRange(opt.value)}
              className={cn(
                enachUi.segmentBtn,
                duesRange === opt.value && enachUi.segmentBtnActive
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <Input
          value={duesQuery}
          onChange={(e) => setDuesQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && loadAll()}
          placeholder="Search loan / name / mobile / UMRN"
          className="h-9 w-full sm:w-64 text-xs rounded-lg"
        />
        {canPresent && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-lg border-rose-300 text-rose-700"
              disabled={!selected.length || submitting}
              onClick={() => setCancelOpen(true)}
            >
              Cancel presentment ({selected.length})
            </Button>
            <Button
              type="button"
              size="sm"
              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={!selected.length}
              onClick={openPresent}
            >
              <Play className="w-3.5 h-3.5" />
              Present ({selected.length})
            </Button>
          </div>
        )}
      </div>

      <div className={enachUi.tableShell}>
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : !dues.length ? (
          <div className="py-12 text-center text-sm text-slate-500">No EMIs in this range.</div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="min-w-[760px] text-xs border-0 rounded-none [&_[data-slot=table-container]]:border-0 [&_[data-slot=table-container]]:rounded-none">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10 py-3" />
                  <TableHead className="py-3">Customer / Loan</TableHead>
                  <TableHead className="py-3">Due</TableHead>
                  <TableHead className="py-3 text-right">Debit</TableHead>
                  <TableHead className="py-3">Status</TableHead>
                  <TableHead className="py-3">Eligibility</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dues.map((row) => {
                  const checked = selected.some((s) => s.repayment_id === row.repayment_id);
                  const isFailed = String(row.presentmentStatus || '').toLowerCase() === 'failed';
                  const failureTitle = [
                    row.presentmentFailureReason,
                    row.statusAtBank ? `Bank: ${row.statusAtBank}` : null,
                    row.presentmentFailureCode ? `Code: ${row.presentmentFailureCode}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ');
                  const expanded = expandedId === row.repayment_id;
                  return (
                    <React.Fragment key={row.repayment_id}>
                      <TableRow className="hover:bg-slate-50/80">
                        <TableCell className="py-3">
                          <Checkbox
                            checked={checked}
                            disabled={
                              !row.eligible && row.presentmentStatus !== 'pending_bank_confirmation'
                            }
                            onCheckedChange={() => toggleRow(row)}
                          />
                        </TableCell>
                        <TableCell className="py-3">
                          <button
                            type="button"
                            className="text-left"
                            onClick={() =>
                              setExpandedId((id) =>
                                id === row.repayment_id ? null : row.repayment_id
                              )
                            }
                          >
                            <div className="font-semibold text-slate-900">
                              {row.customer_name || '—'}
                            </div>
                            <div className="text-slate-500 mt-0.5">{row.mobile}</div>
                            <div className="text-slate-600 mt-1">
                              {row.loan_account_number || row.lead_id || row.loan_application_id}
                              <span className="text-slate-400"> · EMI #{row.emi_number}</span>
                            </div>
                          </button>
                        </TableCell>
                        <TableCell className="py-3 whitespace-nowrap tabular-nums">
                          {String(row.due_date || '').slice(0, 10)}
                        </TableCell>
                        <TableCell className="py-3 text-right font-semibold tabular-nums">
                          {formatInr(row.debitAmount)}
                        </TableCell>
                        <TableCell className="py-3">
                          <div className="space-y-1.5">
                            <PresentmentStatusBadge status={row.presentmentStatus} />
                            {isFailed && (
                              <div
                                className="text-[10px] leading-snug text-rose-700 max-w-[220px]"
                                title={failureTitle}
                              >
                                {row.presentmentFailureReason ||
                                  (row.statusAtBank
                                    ? `Bank: ${row.statusAtBank}`
                                    : 'Bank/provider rejected this presentment')}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="py-3">
                          {row.eligible ? (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Eligible
                                {row.expectedDebitDate ? ` · debit ${row.expectedDebitDate}` : ''}
                              </span>
                              {isFailed && (
                                <div className="text-[10px] text-slate-500">Can re-present</div>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-start gap-1 text-red-700">
                              <XCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span>
                                {(row.exclusions || []).map((e) => e.reason).join('; ') ||
                                  'Not eligible'}
                              </span>
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                      {expanded && (
                        <TableRow className="bg-slate-50/90">
                          <TableCell colSpan={6} className="py-3 text-[11px] text-slate-600">
                            UMRN: <strong>{row.umrn || '—'}</strong>
                            {' · '}Txn: <strong>{row.transaction_id || '—'}</strong>
                            {' · '}Mandate: <strong>{row.mandate_status || '—'}</strong>
                            {isFailed && failureTitle ? ` · Failure: ${failureTitle}` : ''}
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <p className={enachUi.footerMeta}>
        Mode <strong className="text-slate-700">{settings.collection_mode || 'hybrid'}</strong>
        {' · '}Auto <strong className="text-slate-700">{settings.auto_enabled ? 'ON' : 'OFF'}</strong>
        {' · '}Manual{' '}
        <strong className="text-slate-700">{settings.manual_enabled ? 'ON' : 'OFF'}</strong>
        {' · '}T+{settings.advance_window_working_days ?? 2} working days · Cutoffs{' '}
        {settings.cutoff_morning || '07:00'} / {settings.cutoff_evening || '20:00'} IST
      </p>

      <PresentEnachDialog
        open={presentOpen}
        onOpenChange={setPresentOpen}
        validation={validation}
        submitting={submitting}
        onConfirm={confirmPresent}
      />
      <CancelPresentmentDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        itemCount={selected.length}
        reason={cancelReason}
        onReasonChange={setCancelReason}
        forceLocalVoid={forceLocalVoid}
        onForceLocalVoidChange={setForceLocalVoid}
        confirmPastPresentmentDate={confirmPast}
        onConfirmPastChange={setConfirmPast}
        submitting={submitting}
        onSubmit={submitCancel}
      />
    </div>
  );
}
