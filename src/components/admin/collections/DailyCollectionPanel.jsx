import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  CheckCircle2,
  Download,
  RefreshCw,
  ExternalLink,
  Users,
  XCircle,
  Clock3,
  Receipt,
} from 'lucide-react';
import { collectionAPI } from '@/lib/api/collection';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import CollectionKpiGrid from '@/components/admin/collections/shared/CollectionKpiGrid';
import CollectionSection from '@/components/admin/collections/shared/CollectionSection';
import CollectionSegmentedControl from '@/components/admin/collections/shared/CollectionSegmentedControl';
import CollectionDataTable from '@/components/admin/collections/shared/CollectionDataTable';
import CollectionSkeleton from '@/components/admin/collections/shared/CollectionSkeleton';
import { collectionUi, formatInr } from '@/components/admin/collections/shared/collectionUi';
import { downloadBlob, filenameFromContentDisposition } from '@/utils/downloadBlob';
import { cn } from '@/lib/utils';

const PERIOD_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_7_days', label: 'Last 7 days' },
  { value: 'last_30_days', label: 'Last 30 days' },
  { value: 'custom', label: 'Custom' },
];

function maskMobile(mobile) {
  const d = String(mobile || '').replace(/\D/g, '').slice(-10);
  if (d.length !== 10) return mobile || '—';
  return `${d.slice(0, 2)}******${d.slice(-2)}`;
}

function TruncatedId({ value }) {
  if (!value) return '—';
  return (
    <span
      className="font-mono text-[11px] text-[#64748B] max-w-[140px] truncate inline-block align-bottom"
      title={String(value)}
    >
      {value}
    </span>
  );
}

export default function DailyCollectionPanel() {
  const navigate = useNavigate();
  const { admin } = useAdminAuth();
  const role = String(admin?.role_code || admin?.role || '').toLowerCase();
  const canSeeCollectorReport = [
    'super_admin',
    'org_admin',
    'collection_manager',
    'operations',
    'operations_manager',
  ].includes(role);
  const [period, setPeriod] = useState('today');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [summary, setSummary] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [history, setHistory] = useState(null);
  const [exporting, setExporting] = useState(false);

  const skipPageOnlyFetch = useRef(false);
  const pageEffectReady = useRef(false);

  const queryParams = useCallback(
    (pageArg = page) => {
      const params = { period, page: pageArg, limit: 25 };
      if (period === 'custom' && customFrom && customTo) {
        params.from = customFrom;
        params.to = customTo;
      }
      return params;
    },
    [period, page, customFrom, customTo]
  );

  const load = useCallback(
    async ({ page: pageArg = page, includeSummary = true } = {}) => {
      if (period === 'custom' && (!customFrom || !customTo)) return;
      setLoading(true);
      setError('');
      try {
        const params = {
          ...queryParams(pageArg),
          ...(includeSummary ? { includeSummary: 1, summaryPeriod: period } : {}),
        };
        const dailyRes = await collectionAPI.getDailyCollections(params);
        if (dailyRes?.status === 1) {
          setData(dailyRes.data);
          if (includeSummary && dailyRes.data?.summary) {
            setSummary(dailyRes.data.summary);
          }
        } else {
          setError(dailyRes?.message || 'Failed to load daily collections');
        }
      } catch (err) {
        setError(err.message || 'Failed to load daily collections');
      } finally {
        setLoading(false);
      }
    },
    [queryParams, period, page, customFrom, customTo]
  );

  useEffect(() => {
    if (period === 'custom' && (!customFrom || !customTo)) return;
    if (page !== 1) {
      skipPageOnlyFetch.current = true;
      setPage(1);
    }
    load({ page: 1, includeSummary: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: period window only
  }, [period, customFrom, customTo]);

  useEffect(() => {
    if (!pageEffectReady.current) {
      pageEffectReady.current = true;
      return;
    }
    if (skipPageOnlyFetch.current) {
      skipPageOnlyFetch.current = false;
      return;
    }
    load({ includeSummary: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: page only
  }, [page]);

  const openHistory = async (userId) => {
    if (!userId) return;
    setHistoryOpen(true);
    setHistoryLoading(true);
    setHistory(null);
    try {
      const res = await collectionAPI.getDailyCollectionCustomerHistory(userId);
      if (res?.status === 1) setHistory(res.data);
    } catch (err) {
      setHistory({ error: err.message || 'Failed to load history' });
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleExport = async (format) => {
    setExporting(true);
    try {
      const params = {
        period,
        format,
        from: period === 'custom' ? customFrom : undefined,
        to: period === 'custom' ? customTo : undefined,
      };
      const res = await collectionAPI.exportDailyCollections(params);
      const blob = res?.data instanceof Blob ? res.data : new Blob([res]);
      const fileName =
        filenameFromContentDisposition(res?.headers?.['content-disposition']) ||
        `daily-collections.${format === 'xlsx' ? 'xlsx' : 'csv'}`;
      const mime =
        format === 'xlsx'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'text/csv;charset=utf-8';
      downloadBlob(blob, fileName, mime);
    } catch (err) {
      setError(err.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const totals = data?.totals || {};
  const rows = data?.rows || [];
  const pagination = data?.pagination;

  const kpis = [
    {
      key: 'collected',
      label: 'Total Collection',
      value: formatInr(totals.totalCollectedAmount),
      hint: `${data?.from || '—'} → ${data?.to || '—'}`,
      tone: 'success',
      icon: IndianRupee,
    },
    {
      key: 'customers',
      label: 'Customers Paid',
      value: totals.customerCount || 0,
      hint: 'Distinct customers',
      tone: 'info',
      icon: Users,
    },
    {
      key: 'success',
      label: 'Successful Transactions',
      value: totals.successfulTxnCount || 0,
      hint: 'Verified ledger receipts',
      tone: 'success',
      icon: Receipt,
    },
    {
      key: 'failed',
      label: 'Failed Transactions',
      value: totals.failedTxnCount || 0,
      hint: 'Gateway failures',
      tone: 'danger',
      icon: XCircle,
    },
    {
      key: 'pending',
      label: 'Pending Transactions',
      value: totals.pendingTxnCount || 0,
      hint: `${totals.pendingGatewayCount || 0} gateway · ${totals.pendingPunchCount || 0} punches`,
      tone: 'warning',
      icon: Clock3,
    },
  ];

  const btnClass = 'h-9 gap-1.5 text-xs rounded-lg border-[#E2E8F0]';

  return (
    <div className="space-y-5">
      <CollectionSection
        title="Daily Collection"
        subtitle="Verified receipts only · Asia/Kolkata · Excludes failed / pending."
        icon={IndianRupee}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <CollectionSegmentedControl
              options={PERIOD_OPTIONS}
              value={period}
              onChange={(p) => {
                setPage(1);
                setPeriod(p);
              }}
            />
            {period === 'custom' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="h-9 px-2 text-xs rounded-lg border border-[#E2E8F0] bg-white"
                />
                <span className="text-[#94A3B8] text-xs">–</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="h-9 px-2 text-xs rounded-lg border border-[#E2E8F0] bg-white"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className={btnClass}
                  disabled={!customFrom || !customTo}
                  onClick={() => {
                    if (page !== 1) skipPageOnlyFetch.current = true;
                    setPage(1);
                    load({ page: 1, includeSummary: true });
                  }}
                >
                  Apply
                </Button>
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={btnClass}
              disabled={exporting}
              onClick={() => handleExport('csv')}
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={btnClass}
              disabled={exporting}
              onClick={() => handleExport('xlsx')}
            >
              <Download className="w-3.5 h-3.5" /> Export Excel
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={btnClass}
              onClick={() => load({ includeSummary: true })}
            >
              <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} /> Refresh
            </Button>
          </div>
        }
        bodyClassName="space-y-5"
      >
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading && !data ? (
          <CollectionSkeleton variant="kpi" />
        ) : (
          <CollectionKpiGrid items={kpis} columns={5} />
        )}

        <div>
          <div className="mb-3">
            <h4 className={collectionUi.sectionTitle}>Customer-wise Collections</h4>
            <p className={collectionUi.sectionSubtitle}>Click a row for full payment history.</p>
          </div>
          <CollectionDataTable
            loading={loading && !rows.length}
            emptyTitle={!loading && rows.length === 0 ? 'No verified collections' : undefined}
            emptyDescription="No ledger-confirmed payments in this date range."
            emptyIcon={IndianRupee}
            pagination={pagination}
            onPageChange={(p) => setPage(p)}
          >
            {rows.length > 0 && (
              <table className="w-full text-left text-sm">
                <thead className={collectionUi.tableHead}>
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Customer ID</th>
                    <th className="px-4 py-3">Loan Account</th>
                    <th className="px-4 py-3">Mobile</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Mode</th>
                    <th className="px-4 py-3">Collector</th>
                    <th className="px-4 py-3">Transaction ID</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr
                      key={r.ledgerId}
                      className={cn('border-t border-[#E2E8F0] cursor-pointer', collectionUi.tableRowHover)}
                      onClick={() => openHistory(r.userId)}
                    >
                      <td className="px-4 py-3.5 font-semibold text-[#0F172A]">{r.customerName}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#64748B]">{r.customerId}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#0F172A]">
                        {r.loanAccountNumber || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#64748B]">{maskMobile(r.mobile)}</td>
                      <td className={cn('px-4 py-3.5', collectionUi.amount)}>{formatInr(r.amount)}</td>
                      <td className="px-4 py-3.5 text-[13px]">{r.paymentDate}</td>
                      <td className="px-4 py-3.5 text-[13px] text-[#64748B]">{r.paymentTime || '—'}</td>
                      <td className="px-4 py-3.5 text-[13px]">{r.paymentMode}</td>
                      <td className="px-4 py-3.5 text-[13px] text-[#0F172A] max-w-[180px]">
                        <span className="line-clamp-2" title={r.collectorName || 'Unassigned'}>
                          {r.collectorName || 'Unassigned'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <TruncatedId value={r.transactionId} />
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={collectionUi.badgeSuccess}>
                          <CheckCircle2 className="w-3 h-3" /> Success
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CollectionDataTable>
        </div>
      </CollectionSection>

      {summary && (
        <div className="grid gap-5 lg:grid-cols-2">
          <CollectionSection title="Date-wise Breakdown" subtitle="Within selected / summary window.">
            <div className="max-h-64 overflow-y-auto -mx-1">
              <table className="w-full text-sm">
                <thead className={cn('sticky top-0 z-10', collectionUi.tableHead)}>
                  <tr>
                    <th className="px-3 py-2.5 text-left">Date</th>
                    <th className="px-3 py-2.5 text-right">Amount</th>
                    <th className="px-3 py-2.5 text-right">Transactions</th>
                    <th className="px-3 py-2.5 text-right">Customers</th>
                  </tr>
                </thead>
                <tbody>
                  {(summary.daily || []).slice(0, 31).map((d) => (
                    <tr key={d.date} className="border-t border-[#E2E8F0]">
                      <td className="px-3 py-2.5 font-medium">{d.date}</td>
                      <td className={cn('px-3 py-2.5', collectionUi.amount)}>{formatInr(d.amount)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{d.txnCount}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{d.customerCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CollectionSection>

          {canSeeCollectorReport ? (
            <CollectionSection
              title="Collector-wise Collection"
              subtitle="By who collected (punch maker, else loan assignee)."
            >
              <div className="max-h-64 overflow-y-auto -mx-1">
                <table className="w-full text-sm">
                  <thead className={cn('sticky top-0 z-10', collectionUi.tableHead)}>
                    <tr>
                      <th className="px-3 py-2.5 text-left">Collector</th>
                      <th className="px-3 py-2.5 text-right">Amount</th>
                      <th className="px-3 py-2.5 text-right">Transactions</th>
                      <th className="px-3 py-2.5 text-right">Customers</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(summary.collectorWise || []).map((c) => (
                      <tr key={c.collectorId ?? 'unassigned'} className="border-t border-[#E2E8F0]">
                        <td className="px-3 py-2.5 font-medium">{c.collectorName || 'Unassigned'}</td>
                        <td className={cn('px-3 py-2.5', collectionUi.amount)}>{formatInr(c.amount)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{c.txnCount}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{c.customerCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CollectionSection>
          ) : (
            <CollectionSection title="Weekly / Monthly Summary" subtitle="Aggregates for the summary window.">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] mb-2">Weekly</p>
                  {(summary.weekly || []).slice(0, 6).map((w) => (
                    <div key={w.week} className="flex justify-between border-t border-[#E2E8F0] py-2">
                      <span className="text-[13px] text-[#64748B]">{w.week}</span>
                      <span className="font-semibold tabular-nums text-[#059669]">{formatInr(w.amount)}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] mb-2">Monthly</p>
                  {(summary.monthly || []).slice(0, 6).map((m) => (
                    <div key={m.month} className="flex justify-between border-t border-[#E2E8F0] py-2">
                      <span className="text-[13px] text-[#64748B]">{m.month}</span>
                      <span className="font-semibold tabular-nums text-[#059669]">{formatInr(m.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CollectionSection>
          )}
        </div>
      )}

      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Payment history</SheetTitle>
            <SheetDescription>
              {history?.customer
                ? `${history.customer.customerName} · ${history.customer.customerId}`
                : 'Customer repayment history'}
            </SheetDescription>
          </SheetHeader>
          {historyLoading && <p className="mt-6 text-sm text-[#64748B]">Loading…</p>}
          {history?.error && <p className="mt-6 text-sm text-rose-600">{history.error}</p>}
          {history?.totals && (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-[12px] text-[#64748B]">Total repaid</p>
                  <p className="text-xl font-semibold text-[#059669] mt-1">
                    {formatInr(history.totals.totalRepaid)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-[12px] text-[#64748B]">Outstanding</p>
                  <p className="text-xl font-semibold text-[#D97706] mt-1">
                    {formatInr(history.totals.totalOutstanding)}
                  </p>
                </div>
              </div>
              {(history.loans || []).map((loan) => (
                <div key={loan.loanId} className="rounded-xl border border-[#E2E8F0] p-4 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#0F172A]">
                        {loan.loanAccountNumber || loan.leadId || loan.loanId}
                      </p>
                      <p className="text-xs text-[#64748B] capitalize">
                        {String(loan.status || '').replace(/_/g, ' ')}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs gap-1 rounded-lg border-[#E2E8F0]"
                      onClick={() =>
                        navigate(`/admin/accounts/${loan.loanAccountNumber || loan.loanId}`)
                      }
                    >
                      <ExternalLink className="w-3 h-3" /> Account 360
                    </Button>
                  </div>
                  <p className="mt-2 text-xs text-[#64748B]">
                    Outstanding {formatInr(loan.outstandingAmount)}
                  </p>
                </div>
              ))}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] mb-2">
                  Transactions
                </p>
                <div className="space-y-2 max-h-[40vh] overflow-y-auto">
                  {(history.transactions || []).map((t) => (
                    <div key={t.ledgerId} className="rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-sm">
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold tabular-nums text-[#059669]">
                          {formatInr(t.amount)}
                        </span>
                        <span className="text-xs text-[#64748B]">
                          {t.paymentDate} {t.paymentTime || ''}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5 truncate" title={t.transactionId}>
                        {t.paymentMode} · {t.transactionId}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
