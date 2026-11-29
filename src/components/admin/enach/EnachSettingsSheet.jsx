import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export default function EnachSettingsSheet({
  open,
  onOpenChange,
  settings,
  setSettings,
  saving,
  canEdit,
  onSave,
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-lg w-full overflow-y-auto p-0">
        <SheetHeader className="px-6 pt-6 pb-4 border-b border-slate-100">
          <SheetTitle className="text-lg">Collection settings</SheetTitle>
          <SheetDescription className="text-sm leading-relaxed">
            Modes, IST cutoffs, and presentation safety for the eNACH desk.
          </SheetDescription>
        </SheetHeader>

        {!settings ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : (
          <div className="px-6 py-6 space-y-5 text-sm">
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-600">Mode</Label>
              <select
                className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm shadow-sm"
                value={settings.collection_mode || 'hybrid'}
                disabled={!canEdit || saving}
                onChange={(e) => onSave?.({ collection_mode: e.target.value })}
              >
                <option value="automatic">Automatic</option>
                <option value="manual">Manual</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600">Morning cutoff (IST)</Label>
                <Input
                  type="time"
                  className="h-10 rounded-xl"
                  value={settings.cutoff_morning || '07:00'}
                  disabled={!canEdit || saving}
                  onChange={(e) => setSettings?.((s) => ({ ...s, cutoff_morning: e.target.value }))}
                  onBlur={(e) => onSave?.({ cutoff_morning: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600">Evening cutoff (IST)</Label>
                <Input
                  type="time"
                  className="h-10 rounded-xl"
                  value={settings.cutoff_evening || '20:00'}
                  disabled={!canEdit || saving}
                  onChange={(e) => setSettings?.((s) => ({ ...s, cutoff_evening: e.target.value }))}
                  onBlur={(e) => onSave?.({ cutoff_evening: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-600">
                Advance window (working days)
              </Label>
              <Input
                type="number"
                min={0}
                max={10}
                className="h-10 rounded-xl"
                value={settings.advance_window_working_days ?? 2}
                disabled={!canEdit || saving}
                onChange={(e) =>
                  setSettings?.((s) => ({
                    ...s,
                    advance_window_working_days: Number(e.target.value),
                  }))
                }
                onBlur={(e) => onSave?.({ advance_window_working_days: Number(e.target.value) })}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-600">Max presentation amount</Label>
              <Input
                type="number"
                min={0}
                placeholder="No cap"
                className="h-10 rounded-xl"
                value={settings.max_presentation_amount ?? ''}
                disabled={!canEdit || saving}
                onChange={(e) =>
                  setSettings?.((s) => ({
                    ...s,
                    max_presentation_amount: e.target.value === '' ? null : Number(e.target.value),
                  }))
                }
                onBlur={(e) =>
                  onSave?.({
                    max_presentation_amount: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
              />
            </div>

            {canEdit && (
              <div className="flex flex-wrap gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  className={cn(
                    'rounded-xl px-4 h-10 font-semibold',
                    settings.auto_enabled
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
                  )}
                  onClick={() => onSave?.({ auto_enabled: !settings.auto_enabled })}
                >
                  Auto {settings.auto_enabled ? 'ON' : 'OFF'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  className={cn(
                    'rounded-xl px-4 h-10 font-semibold',
                    settings.manual_enabled
                      ? 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  )}
                  onClick={() => onSave?.({ manual_enabled: !settings.manual_enabled })}
                >
                  Manual {settings.manual_enabled ? 'ON' : 'OFF'}
                </Button>
              </div>
            )}

            {settings.withinCutoffNow != null && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                Cutoff window now:{' '}
                <strong className={settings.withinCutoffNow ? 'text-emerald-700' : 'text-amber-700'}>
                  {settings.withinCutoffNow ? 'open' : 'closed'}
                </strong>
              </div>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
