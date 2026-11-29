import { useId } from 'react';
import { cn } from '@/lib/utils';
import { currentObligationMonth } from '@/lib/utils/crifLoanGroups';
import { inr } from './formatters';

function bandTone(band) {
  if (band === 'high') return 'border-rose-200 bg-rose-50 text-rose-900';
  if (band === 'caution') return 'border-amber-200 bg-amber-50 text-amber-950';
  if (band === 'low') return 'border-emerald-200 bg-emerald-50 text-emerald-900';
  return 'border-slate-200 bg-slate-50 text-slate-700';
}

/**
 * Banking-style obligation strip: month + open-date range + EMI vs net salary.
 */
export default function LoanObligationBar({
  month,
  onMonthChange,
  openFrom,
  openTo,
  onOpenFromChange,
  onOpenToChange,
  activeLoanCount,
  obligationTotal,
  excludedCount,
  netSalary,
  salaryRatio,
}) {
  const monthId = useId();
  const fromId = useId();
  const toId = useId();
  const maxMonth = currentObligationMonth();

  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2.5 space-y-2.5">
      <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
        <div className="space-y-1">
          <label htmlFor={monthId} className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Obligation month
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id={monthId}
              type="month"
              value={month || ''}
              max={maxMonth}
              onChange={(event) => onMonthChange(event.target.value)}
              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs tabular-nums"
            />
            {month ? (
              <button
                type="button"
                onClick={() => onMonthChange('')}
                className="h-8 rounded-md border border-slate-200 px-2 text-[11px] text-slate-600 hover:bg-slate-50"
              >
                All months
              </button>
            ) : null}
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor={fromId} className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Opened from
          </label>
          <input
            id={fromId}
            type="date"
            value={openFrom || ''}
            max={openTo || undefined}
            onChange={(event) => onOpenFromChange(event.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor={toId} className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Opened to
          </label>
          <input
            id={toId}
            type="date"
            value={openTo || ''}
            min={openFrom || undefined}
            onChange={(event) => onOpenToChange(event.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs tabular-nums"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold tabular-nums text-slate-900">
          Monthly EMIs {inr(Math.round(Number(obligationTotal) || 0))}
        </span>
        <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] tabular-nums text-slate-600">
          {activeLoanCount} loan{activeLoanCount === 1 ? '' : 's'}
        </span>
        {netSalary != null ? (
          <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] tabular-nums text-slate-600">
            Net salary {inr(Math.round(Number(netSalary) || 0))}
          </span>
        ) : null}
        <span
          className={cn(
            'inline-flex items-center rounded-md border px-2 py-1 text-[11px] font-semibold tabular-nums',
            bandTone(salaryRatio?.band)
          )}
          title={
            salaryRatio?.detail ||
            (salaryRatio?.percent != null
              ? 'Monthly bureau EMIs as a share of net monthly salary'
              : undefined)
          }
        >
          {salaryRatio?.percent != null ? salaryRatio.label : 'Net salary not on file'}
        </span>
        {excludedCount > 0 ? (
          <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] text-amber-900">
            {excludedCount} excluded (dates unavailable)
          </span>
        ) : null}
      </div>
    </div>
  );
}
