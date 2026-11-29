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
import { cn } from '@/lib/utils';

export default function CollectEmiDialog({
  open,
  onOpenChange,
  debitModal,
  setDebitModal,
  submitting,
  onSubmit,
}) {
  if (!debitModal) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-md border-slate-300">
        <DialogHeader>
          <DialogTitle>Collect EMI via eNACH</DialogTitle>
          <DialogDescription>
            {debitModal.customerName || 'Customer'} · {debitModal.applicationNo || '—'}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit?.(e);
          }}
          className="space-y-3 text-xs"
        >
          <div className="border border-slate-200 bg-slate-50 rounded-md p-3 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Phone</span>
              <span className="font-medium">{debitModal.customerPhone || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Bank</span>
              <span className="font-medium">
                {debitModal.bankName}
                {debitModal.accountNumber ? ` · ${debitModal.accountNumber}` : ''}
              </span>
            </div>
          </div>

          {(debitModal.regularAmount != null || debitModal.mandateMax != null) && (
            <div className="border border-slate-200 rounded-md p-3 space-y-1.5">
              {debitModal.regularAmount != null && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Regular EMI</span>
                  <span className="tabular-nums font-semibold">{formatInr(debitModal.regularAmount)}</span>
                </div>
              )}
              {debitModal.penaltyAmount != null && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Penalty</span>
                  <span className="tabular-nums font-semibold text-rose-700">
                    {formatInr(debitModal.penaltyAmount)}
                  </span>
                </div>
              )}
              {debitModal.paidSoFar != null && Number(debitModal.paidSoFar) > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Paid so far</span>
                  <span className="tabular-nums font-semibold">{formatInr(debitModal.paidSoFar)}</span>
                </div>
              )}
              {debitModal.mandateMax != null && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Mandate max</span>
                  <span className="tabular-nums font-semibold">{formatInr(debitModal.mandateMax)}</span>
                </div>
              )}
              {debitModal.remainingCapacity != null && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Remaining capacity</span>
                  <span
                    className={cn(
                      'tabular-nums font-semibold',
                      Number(debitModal.remainingCapacity) < 0 ? 'text-rose-700' : 'text-emerald-700'
                    )}
                  >
                    {formatInr(debitModal.remainingCapacity)}
                  </span>
                </div>
              )}
              {debitModal.overMandateCap && (
                <p className="text-[11px] text-rose-700 pt-1">
                  Debit exceeds mandate ceiling. Ask the customer to re-authorize e-mandate.
                </p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="collect-amount">Amount to collect (₹)</Label>
            <Input
              id="collect-amount"
              type="number"
              min="1"
              step="0.01"
              required
              value={debitModal.amount}
              onChange={(e) => setDebitModal({ ...debitModal, amount: e.target.value })}
              className="tabular-nums font-semibold"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="collect-date">Presentment date</Label>
            <Input
              id="collect-date"
              type="date"
              required
              value={debitModal.presentmentDate}
              onChange={(e) => setDebitModal({ ...debitModal, presentmentDate: e.target.value })}
            />
          </div>
          <Alert className="border-slate-200 bg-slate-50">
            <AlertDescription className="text-[11px] text-slate-600">
              Expected bank debit follows EMI due date (or tomorrow if already due). Provider accept ≠
              settled.
            </AlertDescription>
          </Alert>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange?.(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={submitting || debitModal.overMandateCap || debitModal.canCollect === false}
            >
              {submitting ? <Spinner className="h-3.5 w-3.5 border-white" /> : null}
              Confirm debit
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
