import { useCallback, useEffect, useState } from 'react';
import { collectionAPI } from '@/lib/api/collection';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2, CheckCircle2, XCircle, ExternalLink, Eye } from 'lucide-react';
import { collectionUi, formatInr } from '@/components/admin/collections/shared/collectionUi';
import CollectionDataTable from '@/components/admin/collections/shared/CollectionDataTable';
import CollectionFilterBar from '@/components/admin/collections/shared/CollectionFilterBar';
import { cn } from '@/lib/utils';

const tableHeadCell = cn(collectionUi.tableHead, 'h-10 px-4 py-3 bg-[#F8FAFC]');
const fieldControl = 'h-9 text-sm rounded-lg border-[#E2E8F0]';
import { PAYMENT_APPROVALS_REFRESH_EVENT } from '@/components/admin/header/PaymentApprovalsBell';

const TYPE_LABELS = {
  full_payment: 'Full payment',
  part_payment: 'Part payment',
  prepayment: 'Prepayment / Close account',
  settlement: 'Settlement',
  penalty_waiver_close: 'Closed Without Full Penalty',
};

export default function CollectionApprovalPanel() {
  const [loading, setLoading] = useState(true);
  const [punches, setPunches] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [rejectId, setRejectId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [reviewPunch, setReviewPunch] = useState(null);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await collectionAPI.getPendingCollectionPunches({ page, limit: 20, search });
      if (res.status === 1) {
        setPunches(res.data?.punches || []);
        setPagination(res.data?.pagination || { page: 1, totalPages: 1 });
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load(1);
  }, [load]);

  const handleApprove = async (punch) => {
    setBusyId(punch.id);
    try {
      await collectionAPI.approveCollectionPunch(punch.id, {});
      window.dispatchEvent(new Event(PAYMENT_APPROVALS_REFRESH_EVENT));
      setReviewPunch(null);
      await load(pagination.page);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Approve failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectId || !rejectReason.trim()) return;
    setBusyId(rejectId);
    try {
      await collectionAPI.rejectCollectionPunch(rejectId, { reason: rejectReason.trim() });
      window.dispatchEvent(new Event(PAYMENT_APPROVALS_REFRESH_EVENT));
      setRejectId(null);
      setRejectReason('');
      setReviewPunch(null);
      await load(pagination.page);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Reject failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <CollectionFilterBar>
        <div className="min-w-0 flex-1">
          <h3 className={collectionUi.sectionTitle}>Collection approval</h3>
          <p className={collectionUi.sectionSubtitle}>Review proof beside amount before ledger posting</p>
        </div>
        <Input
          className="max-w-xs h-9 text-xs rounded-lg border-[#E2E8F0]"
          placeholder="Search application / ref"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load(1)}
        />
      </CollectionFilterBar>

      {error && (
        <p className="text-sm text-red-600 border border-red-200 bg-red-50 rounded-lg px-3 py-2">{error}</p>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        <div className="xl:col-span-3">
          <CollectionDataTable
            loading={loading && punches.length === 0}
            emptyTitle={!loading && punches.length === 0 ? 'No collections pending approval' : undefined}
            pagination={
              pagination.totalPages > 1
                ? { page: pagination.page, totalPages: pagination.totalPages }
                : null
            }
            onPageChange={(page) => load(page)}
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-[#E2E8F0]">
                  <TableHead className={tableHeadCell}>Application</TableHead>
                  <TableHead className={tableHeadCell}>Borrower</TableHead>
                  <TableHead className={tableHeadCell}>Type</TableHead>
                  <TableHead className={tableHeadCell}>Collected</TableHead>
                  <TableHead className={tableHeadCell}>Mode</TableHead>
                  <TableHead className={cn(tableHeadCell, 'text-right')}>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {punches.map((p) => (
                  <TableRow
                    key={p.id}
                    className={reviewPunch?.id === p.id ? 'bg-blue-50/60' : undefined}
                  >
                    <TableCell className="font-mono text-xs">
                      {p.loan_account_number || p.lead_id || p.loan_application_id}
                    </TableCell>
                    <TableCell className="text-sm">{p.borrower_name || '—'}</TableCell>
                    <TableCell className="text-xs">
                      {TYPE_LABELS[p.collection_type] || p.collection_type || 'Full payment'}
                    </TableCell>
                    <TableCell className="text-sm font-medium tabular-nums">
                      {formatInr(p.collected_amount || p.reference_amount)}
                    </TableCell>
                    <TableCell className="text-xs">{p.payment_mode || '—'}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8"
                        onClick={() => setReviewPunch(p)}
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CollectionDataTable>
        </div>

        <div className={cn(collectionUi.card, collectionUi.cardPad, 'xl:col-span-2 space-y-3 min-h-[280px]')}>
          {!reviewPunch ? (
            <p className={cn(collectionUi.muted, 'py-12 text-center')}>
              Select a punch to preview proof and confirm amounts.
            </p>
          ) : (
            <>
              <div>
                <h4 className={collectionUi.sectionTitle}>
                  {reviewPunch.borrower_name || 'Borrower'}
                </h4>
                <p className="text-xs font-mono text-blue-700 mt-0.5">
                  {reviewPunch.loan_account_number || reviewPunch.lead_id || reviewPunch.loan_application_id}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-[#E2E8F0] px-3 py-2 bg-[#F8FAFC]/50">
                  <p className={cn(collectionUi.tableHead, 'normal-case px-0 py-0 bg-transparent')}>Collected</p>
                  <p className="font-semibold tabular-nums text-emerald-700">
                    {formatInr(reviewPunch.collected_amount || reviewPunch.reference_amount)}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] px-3 py-2 bg-[#F8FAFC]/50">
                  <p className={cn(collectionUi.tableHead, 'normal-case px-0 py-0 bg-transparent')}>Reference / EMI</p>
                  <p className="font-semibold tabular-nums">
                    {formatInr(reviewPunch.reference_amount || reviewPunch.emi_amount || 0)}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] px-3 py-2 bg-[#F8FAFC]/50">
                  <p className={cn(collectionUi.tableHead, 'normal-case px-0 py-0 bg-transparent')}>Type</p>
                  <p className="font-medium">
                    {TYPE_LABELS[reviewPunch.collection_type] || reviewPunch.collection_type}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] px-3 py-2 bg-[#F8FAFC]/50">
                  <p className={cn(collectionUi.tableHead, 'normal-case px-0 py-0 bg-transparent')}>Mode / Payment date</p>
                  <p className="font-medium">
                    {reviewPunch.payment_mode || '—'} · {reviewPunch.collection_date || '—'}
                  </p>
                </div>
              </div>
              <p className={collectionUi.muted}>
                Ref: <span className="font-mono">{reviewPunch.reference_no || '—'}</span>
                {' · '}By {reviewPunch.requested_by_name || '—'}
                {reviewPunch.requested_at ? (
                  <>
                    {' · '}Recorded {String(reviewPunch.requested_at).slice(0, 16).replace('T', ' ')}
                  </>
                ) : null}
                {Number(reviewPunch.requires_elevated_approval) === 1 || Number(reviewPunch.backdate_days) > 30 ? (
                  <>
                    {' · '}
                    <span className="text-amber-700 font-medium">Elevated approval</span>
                  </>
                ) : null}
                {reviewPunch.collection_date && reviewPunch.requested_at
                && String(reviewPunch.collection_date).slice(0, 10) !== String(reviewPunch.requested_at).slice(0, 10) ? (
                  <>
                    {' · '}
                    <span className="text-sky-700 font-medium">Backdated</span>
                  </>
                ) : null}
              </p>
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] min-h-[160px] flex items-center justify-center overflow-hidden">
                {reviewPunch.proof_url ? (
                  /\.(png|jpe?g|gif|webp)$/i.test(reviewPunch.proof_url) ? (
                    <img
                      src={reviewPunch.proof_url}
                      alt="Payment proof"
                      className="max-h-56 w-full object-contain"
                    />
                  ) : (
                    <a
                      href={reviewPunch.proof_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-blue-700 hover:underline"
                    >
                      Open proof
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )
                ) : (
                  <span className="text-xs text-slate-400">No proof uploaded</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  size="sm"
                  className="h-8 bg-emerald-600 hover:bg-emerald-700"
                  disabled={busyId === reviewPunch.id}
                  onClick={() => handleApprove(reviewPunch)}
                >
                  {busyId === reviewPunch.id ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                  )}
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8"
                  disabled={busyId === reviewPunch.id}
                  onClick={() => {
                    setRejectId(reviewPunch.id);
                    setRejectReason('');
                  }}
                >
                  <XCircle className="w-3 h-3 mr-1" />
                  Reject
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      {rejectId && (
        <div className={cn(collectionUi.card, 'px-4 py-3 space-y-3 bg-[#F8FAFC]')}>
          <p className={cn(collectionUi.body, 'font-medium')}>Rejection reason</p>
          <Input
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Reason"
            className={fieldControl}
          />
          <div className="flex gap-2">
            <Button size="sm" variant="destructive" onClick={handleReject} disabled={busyId === rejectId}>
              Confirm reject
            </Button>
            <Button size="sm" variant="outline" onClick={() => setRejectId(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
