import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  RefreshCw,
  Sparkles,
  AlertTriangle,
  Filter,
  Search,
  RotateCcw,
  Download,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useApplicationContext } from '../context/ApplicationContext';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminAPI } from '@/lib/api/admin';
import { cn } from '@/lib/utils';
import {
  groupTradelinesByCategory,
  filterTradelines,
  filterTradelinesActiveInMonth,
  filterTradelinesByOpenDateRange,
  filterInquiriesByWindow,
  enquiryWindowCounts,
  sumMonthlyObligation,
  currentObligationMonth,
  obligationSalaryRatio,
  resolveNetMonthlySalary,
  CRIF_LOAN_GROUP_ORDER,
  CRIF_LOAN_GROUP_LABELS,
} from '@/lib/utils/crifLoanGroups';
import {
  EMPTY_CIBIL_LOAN_FILTERS,
  cibilLoanFiltersActive,
} from '@/lib/utils/cibilLoanFilters';
import { toCrifReportViewModel } from '@/lib/utils/cibilToCrifViewModel';
import { downloadCrifExcel, flattenLoanGroups } from '@/lib/utils/crifExcelExport';
import { inr, formatWhen, scoreBand } from './crif/formatters';
import CollapsibleSection from './crif/CollapsibleSection';
import GroupedLoanTable from './crif/GroupedLoanTable';
import LoanObligationBar from './crif/LoanObligationBar';
import EnquirySummary from './crif/EnquirySummary';
import ConsumerInfoCard from './crif/ConsumerInfoCard';

const HIGH_DPD_DAYS = 30;

function scoreRing(score) {
  const n = Number(score);
  if (!Number.isFinite(n)) return 'border-slate-200';
  if (n >= 750) return 'border-emerald-400';
  if (n >= 700) return 'border-sky-400';
  if (n >= 650) return 'border-amber-400';
  if (n >= 600) return 'border-orange-400';
  return 'border-rose-400';
}

export default function CibilReportTab() {
  const { data, loanApp, applicationId, setMessage } = useApplicationContext();
  const { admin } = useAdminAuth();
  const applicationRef = loanApp?.application_number || applicationId;

  const role = String(admin?.role_code || admin?.role || '').toLowerCase();
  const canFetch = [
    'credit_manager',
    'underwriter',
    'approver',
    'super_admin',
    'org_admin',
    'admin',
  ].includes(role);

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [rebuilding, setRebuilding] = useState(false);
  const [loanFilters, setLoanFilters] = useState(EMPTY_CIBIL_LOAN_FILTERS);
  const [obligationMonth, setObligationMonth] = useState(currentObligationMonth);
  const [openDateFrom, setOpenDateFrom] = useState('');
  const [openDateTo, setOpenDateTo] = useState('');
  const [enquiryWindow, setEnquiryWindow] = useState(180);
  const [refetchOpen, setRefetchOpen] = useState(false);
  const [excelExporting, setExcelExporting] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!applicationRef) return;
    setLoading(true);
    setError('');
    try {
      const res = await adminAPI.getVioCibilReport(applicationRef);
      if (res?.status === 1) {
        setReport(res.data || null);
        if (res.data?.rebuilt) {
          setMessage?.('CIBIL report rebuilt from stored payload (no charge)');
        }
      } else {
        setReport(null);
        if (res?.message) setError(res.message);
      }
    } catch (err) {
      setReport(null);
      setError(err?.response?.data?.message || err?.message || 'Failed to load CIBIL report');
    } finally {
      setLoading(false);
    }
  }, [applicationRef, setMessage]);

  useEffect(() => {
    load();
  }, [load]);

  const pull = useCallback(async () => {
    if (!applicationRef) return;
    setFetching(true);
    setError('');
    setRefetchOpen(false);
    try {
      const res = await adminAPI.fetchVioCibilReport(applicationRef);
      if (res?.status === 1 && res.data) {
        setReport(res.data);
        setMessage?.('CIBIL report fetched successfully');
      } else {
        setError(res?.message || 'CIBIL fetch failed');
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to fetch CIBIL report';
      const missing = err?.response?.data?.missing;
      setError(
        Array.isArray(missing) && missing.length
          ? `${msg} (missing: ${missing.join(', ')})`
          : msg
      );
      setMessage?.('');
    } finally {
      setFetching(false);
    }
  }, [applicationRef, setMessage]);

  const rebuild = useCallback(async () => {
    if (!applicationRef) return;
    setRebuilding(true);
    setError('');
    try {
      const res = await adminAPI.rebuildVioCibilReport(applicationRef);
      if (res?.status === 1 && res.data) {
        setReport(res.data);
        setMessage?.('CIBIL report rebuilt from stored payload (no charge)');
      } else {
        setError(res?.message || 'Rebuild failed');
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to rebuild CIBIL report';
      setError(msg);
      setMessage?.('');
    } finally {
      setRebuilding(false);
    }
  }, [applicationRef, setMessage]);

  const view = useMemo(() => toCrifReportViewModel(report), [report]);
  const showRebuild = Boolean(canFetch && report?.canRebuild);
  const band = useMemo(() => scoreBand(view?.score), [view?.score]);

  const allTradelines = useMemo(
    () => (Array.isArray(view?.tradelines) ? view.tradelines : []),
    [view]
  );

  const monthlyTradelines = useMemo(() => {
    const byMonth = filterTradelinesActiveInMonth(allTradelines, obligationMonth);
    const byOpenDate = filterTradelinesByOpenDateRange(
      byMonth.tradelines,
      openDateFrom,
      openDateTo
    );
    return {
      tradelines: byOpenDate.tradelines,
      excludedCount: byMonth.excludedCount + byOpenDate.excludedCount,
    };
  }, [allTradelines, obligationMonth, openDateFrom, openDateTo]);

  const filteredTradelines = useMemo(
    () => filterTradelines(monthlyTradelines.tradelines, loanFilters),
    [monthlyTradelines.tradelines, loanFilters]
  );

  const loanGroups = useMemo(
    () => groupTradelinesByCategory(filteredTradelines),
    [filteredTradelines]
  );

  const monthlyObligation = useMemo(
    () => sumMonthlyObligation(monthlyTradelines.tradelines),
    [monthlyTradelines.tradelines]
  );

  const netSalary = useMemo(() => resolveNetMonthlySalary(data), [data]);
  const salaryRatio = useMemo(
    () => obligationSalaryRatio(monthlyObligation, netSalary),
    [monthlyObligation, netSalary]
  );

  const resetLoanFilters = useCallback(() => {
    setLoanFilters(EMPTY_CIBIL_LOAN_FILTERS);
    setObligationMonth(currentObligationMonth());
    setOpenDateFrom('');
    setOpenDateTo('');
  }, []);

  const filteredInquiries = useMemo(
    () => filterInquiriesByWindow(view?.inquiry_history || [], enquiryWindow),
    [view?.inquiry_history, enquiryWindow]
  );

  const canExportExcel =
    Boolean(view) || allTradelines.length > 0 || (view?.inquiry_history || []).length > 0;

  const filtersActive =
    cibilLoanFiltersActive(loanFilters) ||
    obligationMonth !== currentObligationMonth() ||
    Boolean(openDateFrom) ||
    Boolean(openDateTo);

  const exportExcel = useCallback(async () => {
    if (!canExportExcel || !view) return;
    setExcelExporting(true);
    try {
      const fileName = await downloadCrifExcel({
        summary: {
          id: report?.checkId || report?.id || null,
          provider: 'Vio / TransUnion CIBIL',
          score: view.score,
          summary: view.summary,
          fetchedAt: view.fetchedAt,
        },
        tradelines: flattenLoanGroups(loanGroups),
        inquiries: filteredInquiries,
        inquiryCounts: enquiryWindowCounts(view.inquiry_history || []),
        meta: {
          applicationRef,
          leadId: loanApp?.lead_id || applicationRef,
          customerName: loanApp?.full_name || loanApp?.customer_name || view.consumer?.name,
          customerCode: loanApp?.customer_code,
          loanAccountNumber: loanApp?.loan_account_number,
          riskBand: band?.label,
        },
      });
      setMessage?.(`Exported ${fileName}`);
    } catch (err) {
      setMessage?.(err?.message || 'Excel export failed');
    } finally {
      setExcelExporting(false);
    }
  }, [
    canExportExcel,
    view,
    report,
    loanGroups,
    filteredInquiries,
    applicationRef,
    loanApp,
    band?.label,
    setMessage,
  ]);

  const riskSentence = useMemo(() => {
    if (!view) return '';
    const s = view.summary || {};
    const overdue = Number(s.overdueAccounts) || 0;
    const dpd = Number(s.daysPastDue) || 0;
    const overdueAmt = s.totalOverdueAmount;
    const parts = [`Credit score ${view.score ?? '—'} (${band.label}).`];
    if (overdue > 0) parts.push(`${overdue} loan${overdue === 1 ? '' : 's'} overdue.`);
    if (dpd > 0) parts.push(`Highest delay ${dpd} days.`);
    if (Number(overdueAmt) > 0) parts.push(`${inr(overdueAmt)} overdue.`);
    if (overdue === 0 && dpd === 0) parts.push('No overdue loans on the report.');
    return parts.join(' ');
  }, [view, band.label]);

  const kpiCards = view
    ? [
        {
          label: 'Open loans',
          value: view.summary?.activeAccounts ?? '—',
          tone: 'bg-emerald-50 border-emerald-200 text-emerald-950',
        },
        {
          label: 'Overdue loans',
          value: view.summary?.overdueAccounts ?? '—',
          tone:
            Number(view.summary?.overdueAccounts) > 0
              ? 'bg-rose-50 border-rose-200 text-rose-950'
              : 'bg-slate-50 border-slate-200 text-slate-900',
        },
        {
          label: 'Max DPD',
          value: view.summary?.daysPastDue ?? '—',
          tone:
            Number(view.summary?.daysPastDue) > 0
              ? 'bg-rose-50 border-rose-200 text-rose-950'
              : 'bg-slate-50 border-slate-200 text-slate-900',
        },
        {
          label: 'Inquiries (6m)',
          value: view.summary?.inquiries6m ?? '—',
          tone: 'bg-amber-50 border-amber-200 text-amber-950',
        },
        {
          label: 'Amount overdue',
          value: inr(view.summary?.totalOverdueAmount),
          tone:
            Number(view.summary?.totalOverdueAmount) > 0
              ? 'bg-rose-50 border-rose-200 text-rose-950'
              : 'bg-emerald-50 border-emerald-200 text-emerald-950',
        },
      ]
    : [];

  if (loading && !report) {
    return (
      <div className="py-16 flex flex-col items-center justify-center bg-white rounded-lg border border-slate-200">
        <Spinner size="lg" variant="primary" />
        <p className="text-sm text-slate-500 mt-4">Loading CIBIL report…</p>
      </div>
    );
  }

  const fetchedLabel = formatWhen(view?.fetchedAt);

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="sticky top-0 z-20 -mx-1 px-1 py-2 bg-slate-50/95 backdrop-blur supports-[backdrop-filter]:bg-slate-50/80 border-b border-slate-200/80">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 bg-white shadow-sm',
                view?.score != null ? scoreRing(view.score) : 'border-slate-200'
              )}
            >
              <span
                className={cn(
                  'font-bold tabular-nums text-slate-900',
                  String(view?.score ?? '—').length > 3 ? 'text-xs' : 'text-sm'
                )}
              >
                {view?.score ?? '—'}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">CIBIL Report</h3>
                {view?.score != null && (
                  <Badge
                    className={cn(
                      'text-[10px] font-medium border-none px-2 py-0.5 normal-case',
                      band.tone
                    )}
                  >
                    {band.label}
                  </Badge>
                )}
                {report?.status && (
                  <Badge variant="outline" className="text-[10px] normal-case">
                    {report.status}
                  </Badge>
                )}
                {fetchedLabel && (
                  <span className="text-[11px] text-slate-500 truncate">
                    Fetched {fetchedLabel}
                  </span>
                )}
              </div>
              <p
                className="text-[11px] text-slate-500 mt-0.5 truncate"
                title={view ? riskSentence : undefined}
              >
                {view
                  ? riskSentence
                  : 'TransUnion CIBIL via Vio · separate from Digitap CRIF'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs rounded-lg"
              onClick={() => load()}
              disabled={loading || fetching}
            >
              <RefreshCw className={cn('w-3.5 h-3.5 mr-1.5', loading && 'animate-spin')} />
              Refresh
            </Button>
            {report?.htmlUrl && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs rounded-lg"
                onClick={() => window.open(report.htmlUrl, '_blank', 'noopener,noreferrer')}
              >
                <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                Open HTML report
              </Button>
            )}
            {canExportExcel && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs rounded-lg border-emerald-300 text-emerald-900 hover:bg-emerald-50"
                disabled={excelExporting || loading}
                onClick={exportExcel}
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                {excelExporting ? 'Exporting…' : 'Export Excel'}
              </Button>
            )}
            {showRebuild && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs rounded-lg border-emerald-300 text-emerald-900 hover:bg-emerald-50"
                disabled={rebuilding || fetching || loading}
                onClick={rebuild}
              >
                <RefreshCw className={cn('w-3.5 h-3.5 mr-1.5', rebuilding && 'animate-spin')} />
                {rebuilding ? 'Rebuilding…' : 'Rebuild (no charge)'}
              </Button>
            )}
            {canFetch && (
              <Button
                size="sm"
                className={cn(
                  'h-8 text-xs rounded-lg',
                  report
                    ? 'border border-amber-300 bg-white text-amber-900 hover:bg-amber-50'
                    : 'bg-violet-700 hover:bg-violet-800 text-white'
                )}
                variant={report ? 'outline' : 'default'}
                disabled={fetching || rebuilding}
                onClick={() => (report ? setRefetchOpen(true) : pull())}
              >
                {report ? (
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                ) : (
                  <Sparkles className={cn('w-3.5 h-3.5 mr-1.5', fetching && 'animate-pulse')} />
                )}
                {fetching ? 'Fetching…' : report ? 'Re-fetch' : 'Fetch CIBIL'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="rounded-lg">
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}

      {!report && !loading && (
        <div className="py-14 text-center bg-white rounded-lg border border-slate-200">
          <p className="text-sm text-slate-600 font-medium">No CIBIL report on file</p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Fetch TransUnion CIBIL via Vio for this application. This is separate from Digitap CRIF
            and may incur a provider charge.
          </p>
          {canFetch && (
            <Button
              className="mt-6 h-9 text-xs rounded-lg bg-violet-700 hover:bg-violet-800"
              onClick={pull}
              disabled={fetching}
            >
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              {fetching ? 'Fetching…' : 'Fetch CIBIL'}
            </Button>
          )}
        </div>
      )}

      {report?.status === 'failed' && report?.error && (
        <Alert variant="destructive" className="rounded-lg">
          <AlertDescription className="text-xs">{report.error}</AlertDescription>
        </Alert>
      )}

      {view && report?.status !== 'failed' && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
            {kpiCards.map((card) => (
              <div
                key={card.label}
                className={cn('rounded-md border px-2.5 py-2', card.tone)}
              >
                <p className="text-[10px] font-medium uppercase tracking-wide opacity-80">{card.label}</p>
                <p className="mt-0.5 text-base font-semibold tabular-nums leading-tight">
                  {card.value}
                </p>
              </div>
            ))}
          </div>

          {Number(view.summary?.daysPastDue) > HIGH_DPD_DAYS && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-amber-900">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <p className="text-xs leading-relaxed">
                <span className="font-semibold">
                  High DPD: {view.summary.daysPastDue} days.
                </span>{' '}
                The customer can still apply — review the delayed loans below before the credit
                decision.
              </p>
            </div>
          )}

          <ConsumerInfoCard consumer={view.consumer} />

          <div className="rounded-md border border-slate-200 bg-white p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Filter className="w-4 h-4 text-slate-400" />
                Loans
                <span className="text-xs font-medium text-slate-500">
                  ({filteredTradelines.length}
                  {filtersActive || filteredTradelines.length !== allTradelines.length
                    ? ` of ${allTradelines.length}`
                    : ''}
                  )
                </span>
              </div>
              {filtersActive && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={resetLoanFilters}
                >
                  Clear filters
                </Button>
              )}
            </div>
            <LoanObligationBar
              month={obligationMonth}
              onMonthChange={setObligationMonth}
              openFrom={openDateFrom}
              openTo={openDateTo}
              onOpenFromChange={setOpenDateFrom}
              onOpenToChange={setOpenDateTo}
              activeLoanCount={monthlyTradelines.tradelines.length}
              obligationTotal={monthlyObligation}
              excludedCount={monthlyTradelines.excludedCount}
              netSalary={netSalary}
              salaryRatio={salaryRatio}
            />
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="search"
                  value={loanFilters.search}
                  onChange={(e) =>
                    setLoanFilters((p) => ({ ...p, search: e.target.value }))
                  }
                  placeholder="Search lender, account, type…"
                  className="h-8 w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs focus:outline-none focus:border-slate-400"
                />
              </div>
              <select
                value={loanFilters.status}
                onChange={(e) =>
                  setLoanFilters((p) => ({ ...p, status: e.target.value }))
                }
                className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs"
              >
                <option value="all">All status</option>
                <option value="open">Open only</option>
                <option value="closed">Closed only</option>
              </select>
              <select
                value={loanFilters.overdue}
                onChange={(e) =>
                  setLoanFilters((p) => ({ ...p, overdue: e.target.value }))
                }
                className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs"
              >
                <option value="all">All overdue</option>
                <option value="overdue">Overdue only</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setLoanFilters((p) => ({ ...p, category: 'all' }))}
                className={cn(
                  'rounded-md border px-2 py-1 text-[10px] font-semibold transition-colors',
                  loanFilters.category === 'all'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                )}
              >
                All categories
              </button>
              {CRIF_LOAN_GROUP_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLoanFilters((p) => ({ ...p, category: id }))}
                  className={cn(
                    'rounded-md border px-2 py-1 text-[10px] font-semibold transition-colors',
                    loanFilters.category === id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  )}
                >
                  {CRIF_LOAN_GROUP_LABELS[id]}
                </button>
              ))}
            </div>

            {loanGroups.length > 0 ? (
              <div className="space-y-2 pt-1">
                {loanGroups.map((g) => (
                  <GroupedLoanTable key={g.id} group={g} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 rounded-md border border-dashed border-slate-200 px-4 py-5 text-center">
                {allTradelines.length === 0
                  ? 'No loans listed on the stored report.'
                  : 'No loans match the current filters.'}
              </p>
            )}
          </div>

          <EnquirySummary
            inquiries={view.inquiry_history}
            windowDays={enquiryWindow}
            onWindowChange={setEnquiryWindow}
          />

          {Array.isArray(view.score_factors) && view.score_factors.length > 0 && (
            <CollapsibleSection
              title="Score factors"
              defaultOpen={false}
              count={view.score_factors.length}
            >
              <ul className="space-y-2">
                {view.score_factors.map((f, i) => (
                  <li
                    key={i}
                    className="text-xs text-slate-800 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                  >
                    {f.type ? (
                      <span className="font-mono text-[10px] text-slate-500 mr-2">{f.type}</span>
                    ) : null}
                    {f.description || '—'}
                  </li>
                ))}
              </ul>
            </CollapsibleSection>
          )}
        </>
      )}

      <Dialog open={refetchOpen} onOpenChange={setRefetchOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Re-fetch CIBIL report?</DialogTitle>
            <DialogDescription className="text-xs leading-relaxed">
              This calls Vio / TransUnion again and may incur a provider charge. Prefer{' '}
              <span className="font-medium">Rebuild (no charge)</span> when you only need to remap
              stored data.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setRefetchOpen(false)}
              disabled={fetching}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 text-xs bg-amber-700 hover:bg-amber-800 text-white"
              onClick={pull}
              disabled={fetching}
            >
              {fetching ? 'Fetching…' : 'Re-fetch (charges)'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
