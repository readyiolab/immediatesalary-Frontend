import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';

export default function CancelPresentmentDialog({
  open,
  onOpenChange,
  itemCount = 0,
  reason,
  onReasonChange,
  forceLocalVoid,
  onForceLocalVoidChange,
  confirmPastPresentmentDate,
  onConfirmPastChange,
  submitting,
  onSubmit,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-md border-slate-300">
        <DialogHeader>
          <DialogTitle>Cancel eNACH presentment</DialogTitle>
          <DialogDescription>
            {itemCount} presentment(s) · mandate / UMRN is kept
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit?.();
          }}
          className="space-y-3"
        >
          <Alert className="border-amber-200 bg-amber-50 text-amber-950">
            <AlertDescription className="text-xs">
              Bank debit may still happen if NPCI already filed the presentment. Prefer local void and
              monitor, then ledger-adjust if over-collected after preclosure.
            </AlertDescription>
          </Alert>
          <div className="space-y-1.5">
            <Label htmlFor="cancel-reason">Remark (required)</Label>
            <Textarea
              id="cancel-reason"
              required
              minLength={5}
              rows={3}
              value={reason}
              onChange={(e) => onReasonChange?.(e.target.value)}
              placeholder="e.g. Customer preclosed — void pending presentment"
              className="text-xs"
            />
          </div>
          <label className="flex items-start gap-2 text-xs text-slate-700">
            <Checkbox
              checked={forceLocalVoid}
              onCheckedChange={(v) => onForceLocalVoidChange?.(Boolean(v))}
              className="mt-0.5"
            />
            <span>Force local void if provider does not confirm cancel</span>
          </label>
          <label className="flex items-start gap-2 text-xs text-slate-700">
            <Checkbox
              checked={confirmPastPresentmentDate}
              onCheckedChange={(v) => onConfirmPastChange?.(Boolean(v))}
              className="mt-0.5"
            />
            <span>Confirm even if presentment date is today/past</span>
          </label>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => onOpenChange?.(false)}
            >
              Back
            </Button>
            <Button type="submit" variant="destructive" disabled={submitting}>
              {submitting ? <Spinner className="h-3.5 w-3.5 border-white" /> : null}
              Cancel presentment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
