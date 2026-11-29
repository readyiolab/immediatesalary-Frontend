import React from 'react';
import {
  FileBarChart2,
  TrendingUp,
  AlertTriangle,
  Download,
  Calendar,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import PendingCollectionMISPanel from '@/components/admin/collections/PendingCollectionMISPanel';
import CollectorProductivityMISPanel from '@/components/admin/collections/CollectorProductivityMISPanel';
import CollectionSection from '@/components/admin/collections/shared/CollectionSection';
import CollectionEmptyState from '@/components/admin/collections/shared/CollectionEmptyState';
import { collectionUi, formatInr } from '@/components/admin/collections/shared/collectionUi';

export default function CollectionReport({ data, loading, dashboardData }) {
  if (loading) {
    return <CollectionEmptyState loading title="Running portfolio analytics…" className="py-24" />;
  }

  if (!data) return null;

  const totalDueAllBuckets = Number(data?.summary?.totalDue || 0);
  const recoveryPct = dashboardData?.portfolio?.recoveryRatePct;

  const exportReportCsv = () => {
    const buckets = Array.isArray(data?.buckets) ? data.buckets : [];
    const rows = [
      ['Bucket', 'Accounts', 'Principal Due', 'Penalty Due', 'Total Due'],
      ...buckets.map((b) => [
        b.bucket || '',
        b.count || 0,
        b.principalDue || 0,
        b.penaltyDue || 0,
        b.totalDue || 0,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `overdue-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportAction = (
    <Button
      type="button"
      variant="outline"
      onClick={exportReportCsv}
      className="h-9 px-4 rounded-lg border-[#E2E8F0] gap-2"
    >
      <Download className="w-4 h-4" /> Export buckets
    </Button>
  );

  return (
    <div className={cn(collectionUi.sectionGap, 'animate-in fade-in duration-500')}>
      <CollectionSection
        title="Overdue payment report"
        subtitle="Daily summary of payments and overdue loans"
        icon={FileBarChart2}
        actions={exportAction}
      >
        <p className={collectionUi.muted}>Use the cards below for recovery and ageing snapshots.</p>
      </CollectionSection>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className={cn(collectionUi.kpiCell, 'space-y-4')}>
          <div className="flex items-center gap-2">
            <span className={cn(collectionUi.kpiIconWell, 'bg-emerald-50 text-[#059669]')}>
              <TrendingUp className="w-4 h-4" />
            </span>
            <span className={collectionUi.kpiLabel}>Recovery success</span>
          </div>
          <p className={collectionUi.kpiValue}>
            {recoveryPct != null ? `${recoveryPct}%` : '—'}
          </p>
          <p className={collectionUi.kpiHint}>Collected vs collected + overdue principal.</p>
          <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
            <span className={collectionUi.kpiLabel}>Late charge rate</span>
            <span className="text-xs font-semibold text-[#DC2626]">{data.penaltyRate || '2% per day'}</span>
          </div>
        </div>

        <div className={cn(collectionUi.kpiCell, 'space-y-4')}>
          <div className="flex items-center gap-2">
            <span className={cn(collectionUi.kpiIconWell, 'bg-amber-50 text-[#D97706]')}>
              <Calendar className="w-4 h-4" />
            </span>
            <span className={collectionUi.kpiLabel}>Loan delay periods</span>
          </div>
          <div className="space-y-3">
            {!data.buckets || data.buckets.length === 0 ? (
              <div className="py-4 text-center rounded-lg border border-dashed border-[#E2E8F0]">
                <p className={collectionUi.muted}>No recent delays</p>
              </div>
            ) : (
              data.buckets.map((bucket, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={collectionUi.muted}>{bucket.bucket || 'Bucket'}</span>
                    <span className="text-sm font-semibold tabular-nums text-[#0F172A]">
                      {formatInr(bucket.totalDue || 0)}
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#F8FAFC] rounded-full overflow-hidden">
                    <div
                      className={cn('h-full rounded-full', idx === 0 ? 'bg-[#4F46E5]' : 'bg-[#D97706]')}
                      style={{
                        width: `${totalDueAllBuckets > 0
                          ? Math.max(8, (Number(bucket.totalDue || 0) / totalDueAllBuckets) * 100)
                          : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className={cn(collectionUi.kpiCell, 'space-y-4')}>
          <div className="flex items-center gap-2">
            <span className={cn(collectionUi.kpiIconWell, 'bg-[#EEF2FF] text-[#4F46E5]')}>
              <Users className="w-4 h-4" />
            </span>
            <span className={collectionUi.kpiLabel}>Recovery status</span>
          </div>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <span className={cn(collectionUi.kpiIconWell, 'bg-[#EEF2FF] text-[#4F46E5]')}>
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
              <div>
                <p className={cn(collectionUi.body, 'font-medium')}>Active cases</p>
                <p className={collectionUi.kpiHint}>
                  {data.summary?.totalOverdueAccounts || data.totalOverdueAccounts || 0} open accounts
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 pt-1">
              <span className={cn(collectionUi.kpiIconWell, 'bg-red-50 text-[#DC2626]')}>
                <AlertTriangle className="w-3.5 h-3.5" />
              </span>
              <div>
                <p className={cn(collectionUi.body, 'font-medium')}>Unique people</p>
                <p className={collectionUi.kpiHint}>
                  {data.summary?.uniqueBorrowers || data.uniqueBorrowers || 0} borrowers overdue
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <PendingCollectionMISPanel />
      <CollectorProductivityMISPanel />
    </div>
  );
}