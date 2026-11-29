import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { formatInr } from '@/components/admin/collections/shared/collectionUi';

export default function BulkCollectDialog({
  open,
  onOpenChange,
  selectedMandates = [],
  presentmentDate,
  onPresentmentDateChange,
  submitting,
  onSubmit,
}) {
  const total = selectedMandates.reduce(
    (sum, m) => sum + Number(m.pending_repayment_amount || m.amount || 0),
    0
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-md border-slate-300">
        <DialogHeader>
          <DialogTitle>Bulk collect EMIs</DialogTitle>
          <DialogDescription>
            {selectedMandates.length} loans selected for presentment
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit?.(e);
          }}
          className="space-y-3 text-xs"
        >
          <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-md divide-y divide-slate-100">
            {selectedMandates.map((m, idx) => (
              <div key={m.id || idx} className="p-2.5 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900">
                    {m.application_no || m.transaction_id} · {m.customer_name}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    {m.bank_name || 'Bank'} ({m.customer_account_number || 'A/c'})
                  </div>
                </div>
                <div className="tabular-nums font-bold">
                  {formatInr(m.pending_repayment_amount || m.amount || 0)}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between border border-emerald-200 bg-emerald-50 rounded-md px-3 py-2">
            <span className="font-semibold text-emerald-900">Total</span>
            <span className="tabular-nums text-base font-bold text-emerald-700">{formatInr(total)}</span>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bulk-date">Presentment date</Label>
            <Input
              id="bulk-date"
              type="date"
              required
              value={presentmentDate}
              onChange={(e) => onPresentmentDateChange?.(e.target.value)}
            />
          </div>
          <Alert className="border-slate-200 bg-slate-50">
            <AlertDescription className="text-[11px]">
              Open presentments block duplicates. Expected debit dates follow each EMI due date.
            </AlertDescription>
          </Alert>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange?.(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={submitting || !selectedMandates.length}
            >
              {submitting ? <Spinner className="h-3.5 w-3.5 border-white" /> : null}
              Present all ({selectedMandates.length})
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
