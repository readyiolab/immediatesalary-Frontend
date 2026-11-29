import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { formatInr } from '@/components/admin/collections/shared/collectionUi';

export default function PresentEnachDialog({
  open,
  onOpenChange,
  validation,
  submitting,
  onConfirm,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-md border-slate-300">
        <DialogHeader>
          <DialogTitle>Present eNACH</DialogTitle>
          <DialogDescription>
            Review eligibility before submitting presentments to NPCI.
          </DialogDescription>
        </DialogHeader>
        {!validation ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : (
          <div className="space-y-3 text-xs text-slate-700">
            <p>
              Eligible: <strong>{validation.eligibleCount}</strong> · Excluded:{' '}
              <strong>{validation.excludedCount}</strong>
            </p>
            <p>
              Total eligible: <strong>{formatInr(validation.totalEligibleAmount)}</strong>
            </p>
            <p>
              Expected debit date(s):{' '}
              <strong>{(validation.expectedDebitDates || []).join(', ') || '—'}</strong>
            </p>
            <Alert className="border-amber-200 bg-amber-50 text-amber-950">
              <AlertDescription className="text-xs">
                Provider accept is not bank success. Do not mark paid until clearing settles.
              </AlertDescription>
            </Alert>
            {validation.excludedCount > 0 && (
              <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-md p-2 space-y-1">
                {(validation.results || [])
                  .filter((r) => !r.eligible)
                  .map((r) => (
                    <div key={r.repaymentId} className="text-red-700">
                      #{r.repaymentId}: {(r.exclusions || []).map((e) => e.reason).join('; ')}
                    </div>
                  ))}
              </div>
            )}
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" disabled={submitting} onClick={() => onOpenChange?.(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={submitting || !validation.eligibleCount}
                onClick={onConfirm}
              >
                {submitting ? <Spinner className="h-3.5 w-3.5 border-white" /> : null}
                Confirm & submit
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
