import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  RefreshCw,
  IndianRupee,
  HandCoins,
  Scale,
  MapPin,
  Download,
  AlertTriangle,
  CalendarClock,
  Percent,
  Wallet,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import PendingCollectionMISPanel from '@/components/admin/collections/PendingCollectionMISPanel';
import DailyCollectionPanel from '@/components/admin/collections/DailyCollectionPanel';
import CollectionKpiGrid from '@/components/admin/collections/shared/CollectionKpiGrid';
import CollectionSection from '@/components/admin/collections/shared/CollectionSection';
import CollectionSegmentedControl from '@/components/admin/collections/shared/CollectionSegmentedControl';
import CollectionEmptyState from '@/components/admin/collections/shared/CollectionEmptyState';
import CollectionSkeleton from '@/components/admin/collections/shared/CollectionSkeleton';
import { collectionUi, formatInr } from '@/components/admin/collections/shared/collectionUi';

const PERIOD_OPTIONS = [
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom' },
];

const BUCKET_COLORS = ['#F59E0B', '#F97316', '#EF4444', '#DC2626', '#991B1B', '#7F1D1D'];

function periodLabel(period) {
  if (period === 'week') return 'This Week';
  if (period === 'custom') return 'Selected Period';
  return 'This Month';
}

function trendIntensity(amount, maxAmount) {
  if (!maxAmount || amount <= 0) return 0;
  const ratio = amount / maxAmount;
  if (ratio < 0.15) return 0;
  if (ratio < 0.4) return 1;
  if (ratio < 0.7) return 2;
  return 3;
}

function DpdTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 shadow-md text-xs">
      <p className="font-semibold text-[#0F172A]">{row.bucket}</p>
      <p className="text-[#64748B] mt-0.5">{row.count} accounts</p>
      <p className="font-semibold text-[#DC2626] mt-0.5">{formatInr(row.totalDue)}</p>
    </div>
  );
}

export default function CollectionDashboard({
  data,
  period = 'month',
  customStart = '',
  customEnd = '',
  onPeriodChange,
  onRefresh,
  onViewOverdueList,
  onOpenReports,
  onWorkflowAlert,
  onOpenTodayWork,
  onKpiClick,
}) {
  const [localCustomStart, setLocalCustomStart] = useState(customStart);
  const [localCustomEnd, setLocalCustomEnd] = useState(customEnd);

  const buckets = data?.dpdBuckets || [];
  const chartData = useMemo(
    () =>
      buckets.map((b) => ({
        bucket: b.bucket || '—',
        count: Number(b.count || 0),
        totalDue: Number(b.totalDue || 0),
      })),
    [buckets]
  );

  if (!data) {
    return (
      <div className="space-y-5">
        <DailyCollectionPanel />
        <div className={cn(collectionUi.card, 'p-5')}>
          <CollectionSkeleton />
        </div>
      </div>
    );
  }

  const label = periodLabel(period);
  const month = data.month || {};
  const portfolio = data.portfolio || {};
  const workflow = data.workflow || {};
  const trend = data.trend30Days || [];
  const dueThisMonth = Number(month.dueThisMonth || 0);
  const collected = Number(month.collected || 0);
  const lateChargesCollected = Number(month.lateChargesCollected || 0);
  const pendingAmt = Number(month.pendingThisMonth || 0);
  const progressPct =
    dueThisMonth > 0 ? Math.min(100, Math.round((collected / dueThisMonth) * 100)) : 0;
  const remainingPct = Math.max(0, 100 - progressPct);
  const maxTrend = Math.max(0, ...trend.map((t) => Number(t.overdueAmount || 0)));

  const trendByDate = {};
  for (const t of trend) {
    trendByDate[t.date] = t;
  }

  const kpis = [
    {
      key: 'collected',
      label: `Collected ${label}`,
      value: formatInr(collected),
      hint:
        lateChargesCollected > 0
          ? `${month.collectedCount || 0} repayments · incl. ${formatInr(lateChargesCollected)} late charges`
          : `${month.collectedCount || 0} repayments`,
      tone: 'success',
      icon: IndianRupee,
    },
    {
      key: 'pending',
      label: 'Pending to Collect',
      value: formatInr(month.pendingThisMonth),
      hint: `${month.pendingAccounts || 0} accounts`,
      tone: 'warning',
      icon: Wallet,
      onClick: onKpiClick ? () => onKpiClick('pending') : undefined,
    },
    {
      key: 'recovery',
      label: 'Recovery Rate',
      value: `${portfolio.recoveryRatePct || 0}%`,
      hint: 'Collected vs overdue principal',
      tone: 'indigo',
      icon: Percent,
    },
    {
      key: 'dueToday',
      label: 'Due Today',
      value: data.todayDue?.count || 0,
      hint: formatInr(data.todayDue?.amount),
      tone: 'warning',
      icon: CalendarClock,
      onClick: onKpiClick ? () => onKpiClick('dueToday') : undefined,
    },
    {
      key: 'overdue',
      label: 'Total Overdue',
      value: data.overdue?.count || 0,
      hint: formatInr(data.overdue?.total),
      tone: 'danger',
      icon: AlertTriangle,
      onClick: onKpiClick ? () => onKpiClick('overdue') : undefined,
    },
    {
      key: 'upcoming7',
      label: 'Due in 7 Days',
      value: data.upcoming7Days?.count || 0,
      hint: formatInr(data.upcoming7Days?.amount),
      tone: 'info',
      icon: CalendarClock,
      onClick: onKpiClick ? () => onKpiClick('upcoming7') : undefined,
    },
  ];

  const alertRows = [
    { key: 'ptpDueToday', icon: HandCoins, label: 'PTP Due Today', value: workflow.ptpDueToday || 0 },
    {
      key: 'settlementsPending',
      icon: Scale,
      label: 'Settlements Pending Approval',
      value: workflow.settlementsPendingApproval || 0,
    },
    {
      key: 'waiversPending',
      icon: Scale,
      label: 'Penalty Waivers Pending Approval',
      value: workflow.waiversPendingApproval || 0,
    },
    {
      key: 'visitRequired',
      icon: MapPin,
      label: 'Visit Required',
      value: workflow.visitRequiredCount || 0,
    },
    {
      key: 'punchesPending',
      icon: IndianRupee,
      label: 'Collections Pending Approval',
      value: workflow.punchesPendingApproval || 0,
    },
    {
      key: 'portfolioPending',
      icon: Wallet,
      label: 'Portfolio Pending Accounts',
      value: portfolio.totalPendingAccounts || 0,
    },
  ];

  const btnClass = 'h-9 gap-1.5 text-xs rounded-lg border-[#E2E8F0]';

  return (
    <div className="space-y-7">
      <DailyCollectionPanel />

      <CollectionSection
        title="Recovery Overview"
        subtitle="Period recovery KPIs, overdue distribution, and workflow alerts."
        icon={TrendingUp}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <CollectionSegmentedControl
              options={PERIOD_OPTIONS}
              value={period}
              onChange={(p) => {
                if (p === 'custom') {
                  // Switch UI to custom inputs; fetch when Apply has both dates
                  onPeriodChange?.(
                    'custom',
                    localCustomStart || customStart || undefined,
                    localCustomEnd || customEnd || undefined
                  );
                } else {
                  onPeriodChange?.(p);
                }
              }}
            />
            {period === 'custom' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={localCustomStart}
                  onChange={(e) => setLocalCustomStart(e.target.value)}
                  className="h-9 px-2 text-xs rounded-lg border border-[#E2E8F0] bg-white"
                />
                <span className="text-[#94A3B8] text-xs">–</span>
                <input
                  type="date"
                  value={localCustomEnd}
                  onChange={(e) => setLocalCustomEnd(e.target.value)}
                  className="h-9 px-2 text-xs rounded-lg border border-[#E2E8F0] bg-white"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    localCustomStart &&
                    localCustomEnd &&
                    onPeriodChange?.('custom', localCustomStart, localCustomEnd)
                  }
                  disabled={!localCustomStart || !localCustomEnd}
                  className={btnClass}
                >
                  Apply
                </Button>
              </div>
            )}
            {onOpenReports && (
              <Button type="button" variant="outline" size="sm" onClick={onOpenReports} className={btnClass}>
                <Download className="w-3.5 h-3.5" /> Download MIS
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={onRefresh} className={btnClass}>
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </Button>
          </div>
        }
        bodyClassName="space-y-5"
      >
        <CollectionKpiGrid items={kpis} columns={6} />

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
          <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
            <div>
              <h4 className="text-base font-semibold text-[#0F172A]">
                Period Progress ({label})
              </h4>
              <p className="text-[13px] text-[#64748B] mt-0.5">
                {progressPct}% collected vs due.
              </p>
            </div>
            <p className="text-xl sm:text-2xl font-semibold tabular-nums leading-tight text-[#4F46E5]">
              {progressPct}%
            </p>
          </div>

          <div className="h-3 rounded-full bg-[#E2E8F0] overflow-hidden flex">
            <div
              className="h-full bg-[#059669] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
            <div
              className="h-full bg-[#F59E0B]/70 transition-all duration-500"
              style={{ width: `${remainingPct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mt-5">
            {[
              { label: `Due ${label}`, value: formatInr(dueThisMonth), tone: 'text-[#0F172A]' },
              { label: 'Collected', value: formatInr(collected), tone: 'text-[#059669]' },
              { label: 'Still Pending', value: formatInr(pendingAmt), tone: 'text-[#D97706]' },
              {
                label: `Overdue ${label}`,
                value: formatInr(month.overdueThisMonth),
                tone: 'text-[#DC2626]',
              },
            ].map((stat) => (
              <div key={stat.label} className="min-w-0">
                <p className="text-[11px] leading-snug text-[#64748B]">{stat.label}</p>
                <p className={cn('text-base font-semibold tabular-nums mt-1 break-words', stat.tone)}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        {data.overdue?.count > 0 && (
          <div className="rounded-xl border border-red-100 bg-red-50/40 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h4 className="text-sm font-semibold text-[#0F172A]">Overdue Amount Details</h4>
              {onViewOverdueList && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onViewOverdueList}
                  className={btnClass}
                >
                  View {data.overdue.count} in overdue list
                </Button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
              <div className="min-w-0">
                <p className="text-[11px] leading-snug text-[#64748B]">Principal due</p>
                <p className="text-base font-semibold tabular-nums mt-1 break-words">
                  {formatInr(data.overdue.principal)}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] leading-snug text-[#64748B]">Late charges</p>
                <p className="text-base font-semibold tabular-nums text-[#DC2626] mt-1 break-words">
                  {formatInr(data.overdue.penalty)}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] leading-snug text-[#64748B]">Total to collect</p>
                <p className="text-base font-semibold tabular-nums text-[#DC2626] mt-1 break-words">
                  {formatInr(data.overdue.total)}
                </p>
              </div>
            </div>
          </div>
        )}
      </CollectionSection>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <CollectionSection title="DPD Buckets" subtitle="Overdue loan distribution by days past due.">
          {chartData.length === 0 ? (
            <CollectionEmptyState
              icon={AlertTriangle}
              title="No overdue buckets"
              description="Your portfolio currently has no overdue accounts."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="bucket"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      v >= 100000 ? `${(v / 100000).toFixed(1)}L` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v
                    }
                  />
                  <Tooltip content={<DpdTooltip />} cursor={{ fill: 'rgba(79,70,229,0.06)' }} />
                  <Bar dataKey="totalDue" radius={[6, 6, 0, 0]} maxBarSize={48}>
                    {chartData.map((_, idx) => (
                      <Cell key={idx} fill={BUCKET_COLORS[Math.min(idx, BUCKET_COLORS.length - 1)]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CollectionSection>

        <CollectionSection title="Workflow Alerts" subtitle="Items that need immediate attention.">
          <div className="space-y-2">
            {alertRows.map((row) => {
              const zero = Number(row.value) === 0;
              return (
                <button
                  key={row.label}
                  type="button"
                  onClick={() => onWorkflowAlert?.(row.key)}
                  className={cn(
                    'w-full flex items-center justify-between gap-4 rounded-xl border px-3.5 py-3 text-left transition-colors',
                    zero
                      ? 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                      : 'border-amber-100 bg-amber-50/50 hover:bg-amber-50'
                  )}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2.5 text-[13px] font-medium leading-snug text-[#0F172A]">
                    <span
                      className={cn(
                        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        zero ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-100 text-amber-700'
                      )}
                    >
                      <row.icon className="w-4 h-4" />
                    </span>
                    <span className="min-w-0">{row.label}</span>
                  </span>
                  <span
                    className={cn(
                      'inline-flex min-w-8 shrink-0 items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold tabular-nums',
                      zero ? 'bg-slate-100 text-slate-600' : 'bg-[#DC2626] text-white'
                    )}
                  >
                    {row.value}
                  </span>
                </button>
              );
            })}
          </div>
          {onOpenTodayWork && (
            <Button
              type="button"
              className="mt-4 w-full h-10 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white"
              onClick={onOpenTodayWork}
            >
              Open Today's Work
            </Button>
          )}
        </CollectionSection>
      </div>

      <CollectionSection
        title="Daily Overdue by Due Date (Last 30 Days)"
        subtitle="Heat intensity by overdue amount."
      >
        <div className="grid grid-cols-7 gap-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div
              key={d}
              className="text-center text-[10px] font-semibold uppercase tracking-wide text-[#94A3B8] pb-1"
            >
              {d}
            </div>
          ))}
          {(() => {
            const cells = [];
            const start = new Date();
            start.setHours(12, 0, 0, 0);
            start.setDate(start.getDate() - 29);
            const startDow = start.getDay();
            for (let i = 0; i < startDow; i += 1) {
              cells.push(<div key={`pad-${i}`} className="aspect-square min-h-[2.25rem]" />);
            }
            for (let i = 0; i < 30; i += 1) {
              const date = new Date(start);
              date.setDate(start.getDate() + i);
              const key = date.toISOString().slice(0, 10);
              const isToday = i === 29;
              const point = trendByDate[key];
              const amount = Number(point?.overdueAmount || 0);
              const count = Number(point?.overdueCount || 0);
              const intensity = trendIntensity(amount, maxTrend);
              const heatColors = [
                'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]',
                'bg-amber-50 border-amber-200 text-amber-800',
                'bg-orange-100 border-orange-300 text-orange-900',
                'bg-red-600 border-red-700 text-white',
              ];
              cells.push(
                <div
                  key={key}
                  title={`${date.toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })} · ${count} overdue · ${formatInr(amount)}`}
                  className={cn(
                    'aspect-square min-h-[2.25rem] rounded-lg border flex flex-col items-center justify-center text-[10px] sm:text-[11px] font-semibold leading-none transition-transform hover:scale-105',
                    heatColors[intensity],
                    isToday && 'ring-2 ring-[#4F46E5] ring-offset-1'
                  )}
                >
                  {date.getDate()}
                </div>
              );
            }
            return cells;
          })()}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-[#64748B]">
          <span>Intensity:</span>
          {['None', 'Low', 'Medium', 'High'].map((labelText, idx) => (
            <span key={labelText} className="inline-flex items-center gap-1.5">
              <span
                className={cn(
                  'h-3 w-3 rounded-sm border',
                  [
                    'bg-[#F8FAFC] border-[#E2E8F0]',
                    'bg-amber-50 border-amber-200',
                    'bg-orange-100 border-orange-300',
                    'bg-red-600 border-red-700',
                  ][idx]
                )}
              />
              {labelText}
            </span>
          ))}
        </div>
      </CollectionSection>

      <PendingCollectionMISPanel compact />
    </div>
  );
}
