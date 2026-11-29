import { Link } from 'react-router-dom';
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
import { ArrowDownCircle, RefreshCw, FileText } from 'lucide-react';
import { formatInr } from '@/components/admin/collections/shared/collectionUi';
import { enachUi } from './enachUi';
import { MandateStatusBadge } from './enachStatus';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export default function EnachMandatesTab({
  mandates = [],
  loading,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  onReload,
  pagination,
  currentPage,
  onPageChange,
  selectedMandates = [],
  isSelected,
  toggleSelectMandate,
  toggleSelectAll,
  isAllSelected,
  onCollect,
  onSync,
  syncingMandateId,
  onOpenDetail,
  onBulkCollect,
}) {
  return (
    <div className={enachUi.page}>
      <div className={enachUi.filterBar}>
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search name, phone, loan, UMRN, or txn id"
          className="h-9 w-full sm:w-72 text-xs rounded-lg"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs"
        >
          <option value="all">All mandates</option>
          <option value="authorized">Active</option>
          <option value="initiated">Pending</option>
          <option value="failed">Failed</option>
        </select>
        <Button type="button" variant="outline" size="sm" className="rounded-lg ml-auto" onClick={onReload}>
          <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      <div className={enachUi.tableShell}>
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : !mandates.length ? (
          <div className="py-12 text-center text-sm text-slate-500">No mandates found.</div>
        ) : (
          <div className="overflow-x-auto">
          <Table className="min-w-[900px] text-xs border-0 rounded-none [&_[data-slot=table-container]]:border-0 [&_[data-slot=table-container]]:rounded-none">
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox checked={isAllSelected} onCheckedChange={toggleSelectAll} />
                </TableHead>
                <TableHead>Loan / Customer</TableHead>
                <TableHead>Bank</TableHead>
                <TableHead className="text-right">Mandate max</TableHead>
                <TableHead className="text-right">Pending EMI</TableHead>
                <TableHead>UMRN</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mandates.map((m, idx) => {
                const raw = String(m.status || '').toLowerCase();
                const isFailed = ['failed', 'rejected', 'expired', 'revoked', 'cancelled', 'dropped'].includes(raw);
                const isAuth =
                  !isFailed &&
                  ['authorized', 'registered', 'active', 'success', 'completed'].includes(raw);
                const syncId = m.transaction_id || m.id || m.umrn;
                return (
                  <TableRow key={m.id || m.transaction_id || idx}>
                    <TableCell>
                      <Checkbox
                        checked={isSelected(m)}
                        disabled={!isAuth}
                        onCheckedChange={() => toggleSelectMandate(m)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold">
                        {m.application_no ? (
                          <Link
                            to={`/admin/applications/${m.loan_application_id || m.application_no}`}
                            className="text-slate-900 hover:underline font-mono"
                          >
                            {m.application_no}
                          </Link>
                        ) : (
                          m.transaction_id || '—'
                        )}
                      </div>
                      <div className="text-slate-700">{m.customer_name || '—'}</div>
                      <div className="text-slate-500">{m.customer_phone}</div>
                    </TableCell>
                    <TableCell>
                      <div>{m.bank_name || '—'}</div>
                      <div className="font-mono text-slate-500">{m.customer_account_number || ''}</div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">
                      {formatInr(m.mandate_amount || m.amount || 0)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {m.pending_repayment_amount != null
                        ? formatInr(m.pending_repayment_amount)
                        : '—'}
                    </TableCell>
                    <TableCell className="font-mono text-[11px]">{m.umrn || '—'}</TableCell>
                    <TableCell>
                      <MandateStatusBadge status={m.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        {isAuth && (
                          <Button
                            type="button"
                            size="sm"
                            className="h-7 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={() =>
                              onCollect?.({
                                mandateId: m.id,
                                transactionId: m.transaction_id,
                                repaymentId: m.pending_repayment_id,
                                applicationNo: m.application_no,
                                customerName: m.customer_name,
                                customerPhone: m.customer_phone,
                                bankName: m.bank_name,
                                accountNumber: m.customer_account_number,
                                amount: m.pending_repayment_amount || m.amount,
                                mandateMax: m.mandate_amount || m.amount,
                              })
                            }
                          >
                            Collect
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 rounded-lg"
                          disabled={syncingMandateId === syncId}
                          onClick={() => onSync?.(m)}
                        >
                          {syncingMandateId === syncId ? <Spinner className="h-3 w-3" /> : 'Sync'}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 rounded-lg"
                          onClick={() => onOpenDetail?.(m)}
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

      {(currentPage > 1 || pagination?.hasNext) && (
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg"
            disabled={currentPage <= 1 || loading}
            onClick={() => onPageChange?.(currentPage - 1)}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg"
            disabled={!pagination?.hasNext || loading}
            onClick={() => onPageChange?.(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {selectedMandates.length > 0 && (
        <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-3.5 shadow-md">
          <span className="text-xs font-semibold text-slate-800">
            {selectedMandates.length} mandate(s) selected
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" className="rounded-lg" onClick={() => toggleSelectAll?.()}>
              Clear
            </Button>
            <Button
              type="button"
              size="sm"
              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={onBulkCollect}
            >
              <ArrowDownCircle className="w-3.5 h-3.5" />
              Bulk collect ({selectedMandates.length})
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
