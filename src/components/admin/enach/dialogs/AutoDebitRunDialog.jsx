import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Play, Check } from 'lucide-react';

export default function AutoDebitRunDialog({ open, onOpenChange, onConfirm, settingsHint }) {
  const days = settingsHint?.advance_window_working_days ?? 2;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-md border-slate-300">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Play className="w-4 h-4 fill-current text-emerald-600" />
            Run auto-debit pass?
          </DialogTitle>
          <DialogDescription>
            Runs the eNACH collection engine for the configured advance window.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 text-xs text-slate-700 border border-slate-200 bg-slate-50 p-3 rounded-md">
          <li className="flex gap-2">
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            Selects disbursed EMIs due in T+{days} working days or overdue (inside IST cutoffs when auto is on).
          </li>
          <li className="flex gap-2">
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            Submits presentments; expected debit follows EMI due date (or tomorrow if already due).
          </li>
          <li className="flex gap-2">
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            Settlement polling updates the ledger when the bank confirms.
          </li>
        </ul>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange?.(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
            onClick={onConfirm}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Run auto-debit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
