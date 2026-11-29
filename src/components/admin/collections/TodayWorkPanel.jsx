import { useCallback, useEffect, useState } from 'react';
import { invalidateApiGetCache } from '@/lib/api/apiGetCache';
import { ExternalLink } from 'lucide-react';
import { collectionAPI } from '@/lib/api/collection';
import { Button } from '@/components/ui/button';
import { account360Path } from '@/utils/customerIdentity';
import CollectionSection from '@/components/admin/collections/shared/CollectionSection';
import CollectionEmptyState from '@/components/admin/collections/shared/CollectionEmptyState';
import { collectionUi, formatInr, formatQueueDate } from '@/components/admin/collections/shared/collectionUi';
import { cn } from '@/lib/utils';
import CollectionCasePanel from '@/components/admin/collections/CollectionCasePanel';

function WorkList({ title, count, rows, empty, onOpenLoan, renderMeta }) {
  const total = count ?? rows.length;
  return (
    <CollectionSection title={title} subtitle={`${total} item${total === 1 ? '' : 's'}`}>
      {rows.length === 0 ? (
        <p className={collectionUi.muted}>{empty}</p>
      ) : (
        <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg overflow-hidden">
          {rows.map((row) => (
            <div key={`${title}-${row.id || row.loan_application_id}`} className={cn('px-3 py-2.5 flex items-center justify-between gap-3 text-xs', collectionUi.tableRowHover)}>
              <div className="min-w-0">
                <div className="font-medium text-[#0F172A] truncate">
                  {row.borrower_name || 'Borrower'} · {row.loan_account_number || row.application_number || row.lead_id}
                </div>
                <div className="text-[#64748B] mt-0.5">{renderMeta?.(row)}</div>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button type="button" size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => onOpenLoan(row)}>
                  Open
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0"
                  onClick={() => window.open(account360Path(row.user_id || row.loan_application_id), '_blank')}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </CollectionSection>
  );
}

export default function TodayWorkPanel({ myQueue = false, queueLabel = '', showMyQueueToggle = true, onToggleMyQueue, onGoApproval, onGoPtp }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [openRow, setOpenRow] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await collectionAPI.getTodayWork({ myQueue: myQueue ? 'true' : undefined });
      if (res.status === 1) setData(res.data);
      else setError(res.message || 'Failed to load');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [myQueue]);

  useEffect(() => {
    load();
  }, [load]);

  const openLoan = (row) => setOpenRow(row);

  if (loading) {
    return <CollectionEmptyState loading title="Loading today’s work…" />;
  }

  if (error) {
    return <p className="text-sm text-red-600 p-4">{error}</p>;
  }

  const counts = data?.counts || {};

  return (
    <div className={collectionUi.sectionGap}>
      <div className={cn(collectionUi.filterBar, 'items-center justify-between')}>
        <div>
          <h3 className={collectionUi.sectionTitle}>Today’s work</h3>
          <p className={cn(collectionUi.sectionSubtitle, 'text-[12px]')}>
            {queueLabel || (myQueue ? 'My queue only' : 'All agents')} · PTP {counts.ptpDueToday || 0} · Follow-ups{' '}
            {counts.followUpsDue || 0} · Visits {counts.visitRequired || 0} · Approvals{' '}
            {counts.punchesPending || 0}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {showMyQueueToggle && onToggleMyQueue && (
            <Button
              type="button"
              size="sm"
              variant={myQueue ? 'default' : 'outline'}
              onClick={onToggleMyQueue}
            >
              My queue
            </Button>
          )}
          <Button type="button" size="sm" variant="outline" onClick={() => { invalidateApiGetCache(); load(); }}>
            Refresh
          </Button>
          {onGoApproval && (
            <Button type="button" size="sm" variant="outline" onClick={onGoApproval}>
              Approvals
            </Button>
          )}
          {onGoPtp && (
            <Button type="button" size="sm" variant="outline" onClick={onGoPtp}>
              PTP
            </Button>
          )}
        </div>
      </div>

      {openRow ? (
        <CollectionCasePanel row={openRow} onClose={() => setOpenRow(null)} onSaved={load} />
      ) : null}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <WorkList
          title="PTP due today"
          count={counts.ptpDueToday}
          rows={data?.ptpDueToday || []}
          empty="No promises due today"
          onOpenLoan={openLoan}
          renderMeta={(r) => `${formatInr(r.promise_amount)} · ${formatQueueDate(r.promise_date)}`}
        />
        <WorkList
          title="Follow-ups due"
          count={counts.followUpsDue}
          rows={data?.followUpsDue || []}
          empty="No follow-ups due"
          onOpenLoan={openLoan}
          renderMeta={(r) => `${r.follow_up_status || 'open'} · ${formatQueueDate(r.next_follow_up_date)}`}
        />
        <WorkList
          title="Visit required"
          count={counts.visitRequired}
          rows={data?.visitRequired || []}
          empty="No visit-required loans"
          onOpenLoan={openLoan}
          renderMeta={(r) => `DPD ${r.max_dpd || 0}`}
        />
        <WorkList
          title="Payments waiting for approval"
          count={counts.punchesPending}
          rows={data?.punchesPending || []}
          empty="No payments waiting"
          onOpenLoan={openLoan}
          renderMeta={(r) => `${r.collection_type || 'payment'} · ${formatInr(r.collected_amount)}`}
        />
      </div>
    </div>
  );
}
