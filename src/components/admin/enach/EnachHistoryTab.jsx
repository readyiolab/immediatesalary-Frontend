import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { RefreshCw, FileText } from 'lucide-react';
import { formatInr } from '@/components/admin/collections/shared/collectionUi';
import { enachUi } from './enachUi';
import { DebitStatusBadge } from './enachStatus';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export default function EnachHistoryTab({
  debits = [],
  loading,
  searchDebitQuery,
  setSearchDebitQuery,
  debitsStatusFilter,
  setDebitsStatusFilter,
  onReload,
  debitsPagination,
  debitsPage,
  onPageChange,
  selectedDebitsForCancel = [],
  toggleDebitCancelSelect,
  onOpenCancel,
  onOpenDetail,
}) {
  const isCancelSelected = (d) => {
    const key = d.merchant_request_number || d.id;
    return selectedDebitsForCancel.some((x) => (x.merchant_request_number || x.id) === key);
  };

  return (
    <div className={enachUi.page}>
      <div className={enachUi.filterBar}>
        <Input
          value={searchDebitQuery}
          onChange={(e) => setSearchDebitQuery(e.target.value)}
          placeholder="Search MRN, bank ref, UMRN, or txn"
          className="h-9 w-full sm:w-72 text-xs rounded-lg"
        />
        <select
          value={debitsStatusFilter}
          onChange={(e) => setDebitsStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs"
        >
          <option value="all">All presentments</option>
          <option value="success">Settled</option>
          <option value="in_process">In clearing</option>
          <option value="failure">Failed</option>
        </select>
        <div className="ml-auto flex flex-wrap gap-2">
          {selectedDebitsForCancel.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              className="rounded-lg"
              onClick={() => onOpenCancel?.(selectedDebitsForCancel)}
            >
              Cancel selected ({selectedDebitsForCancel.length})
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" className="rounded-lg" onClick={onReload}>
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
            Refresh
          </Button>
        </div>
      </div>

      <div className={enachUi.tableShell}>
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : !debits.length ? (
          <div className="py-12 text-center text-sm text-slate-500">No presentments found.</div>
        ) : (
          <div className="overflow-x-auto">
          <Table className="min-w-[920px] text-xs border-0 rounded-none [&_[data-slot=table-container]]:border-0 [&_[data-slot=table-container]]:rounded-none">
            <TableHeader>
              <TableRow>
                <TableHead className="w-10" />
                <TableHead>Debit reference</TableHead>
                <TableHead>Mandate / Loan</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Presentment date</TableHead>
                <TableHead>Bank ref</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {debits.map((d, i) => {
                const st = String(d.status || '').toLowerCase();
                const canCancel = st === 'in_process' || st === 'initiated';
                const isFail = st === 'failure' || st === 'failed' || st === 'rejected';
                const reason =
                  d.response_meta?.description || d.reason || d.failure_reason || '';
                return (
                  <TableRow key={d.id || d.merchant_request_number || i}>
                    <TableCell>
                      {canCancel ? (
                        <Checkbox
                          checked={isCancelSelected(d)}
                          onCheckedChange={() => toggleDebitCancelSelect?.(d)}
                        />
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <div className="font-mono font-semibold">
                        {d.merchant_request_number || d.id || '—'}
                      </div>
                      <div className="text-[10px] text-slate-500">{d.pg_transaction_id}</div>
                    </TableCell>
                    <TableCell>
                      <div className="font-mono text-[11px]">
                        {d.mandate?.transaction_id || d.umrn || '—'}
                      </div>
                      <div className="text-slate-500">{d.mandate?.mandate_type || 'ENACH'}</div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">
                      {formatInr(d.amount)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {d.presentment_date || '—'}
                    </TableCell>
                    <TableCell className="font-mono text-[11px]">
                      {d.bank_reference_number || '—'}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <DebitStatusBadge status={d.status} />
                        {isFail && reason && (
                          <div className="text-[10px] text-rose-700 max-w-[200px] truncate" title={reason}>
                            {reason}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex gap-1">
                        {canCancel && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 border-rose-300 text-rose-700"
                            onClick={() => onOpenCancel?.([d])}
                          >
                            Cancel
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7"
                          onClick={() => onOpenDetail?.(d)}
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          </div>
        )}
      </div>

      {(debitsPage > 1 || debitsPagination?.hasNext) && (
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg"
            disabled={debitsPage <= 1 || loading}
            onClick={() => onPageChange?.(debitsPage - 1)}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg"
            disabled={!debitsPagination?.hasNext || loading}
            onClick={() => onPageChange?.(debitsPage + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
