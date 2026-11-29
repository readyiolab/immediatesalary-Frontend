import React from 'react';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

const formatCurrency = (val) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val || 0);

const DashboardStats = React.memo(({ amounts, loading = false }) => {
  const disbursed = Number(amounts?.totalDisbursed || 0);
  const recovered = Number(amounts?.totalRepaid || 0);
  const outstanding = Number(amounts?.outstanding ?? 0);

  const cards = [
    {
      key: 'income',
      label: 'Disbursed',
      value: formatCurrency(disbursed),
      change: Number(amounts?.disbursedChange || 0),
      delta: Number(amounts?.disbursedDelta || 0),
      highlighted: true,
      showTrend: true,
      helperText: null,
    },
    {
      key: 'expense',
      label: 'Recovered',
      value: formatCurrency(recovered),
      change: Number(amounts?.recoveredChange || 0),
      delta: Number(amounts?.recoveredDelta || 0),
      highlighted: false,
      showTrend: true,
      helperText: null,
    },
    {
      key: 'cost',
      label: 'Outstanding',
      value: formatCurrency(outstanding),
      highlighted: false,
      showTrend: false,
      helperText: 'Pending repayment due on active loans',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {cards.map((card) => {
        const up = card.change >= 0;
        return (
          <div
            key={card.key}
            className={cn(
              'rounded-lg p-5 min-h-[168px] flex flex-col justify-between',
              card.highlighted
                ? 'bg-[#2B2B2B] text-white shadow-sm'
                : 'bg-white text-slate-900 border border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)]'
            )}
          >
            <div className="flex items-start justify-between">
              <p
                className={cn(
                  'text-sm font-medium',
                  card.highlighted ? 'text-white/80' : 'text-slate-500'
                )}
              >
                {card.label}
              </p>
              <button
                type="button"
                className={cn(
                  'h-7 w-7 rounded-full flex items-center justify-center',
                  card.highlighted ? 'text-white/70 hover:bg-white/10' : 'text-slate-400 hover:bg-slate-50'
                )}
                aria-label={`${card.label} options`}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>

            {loading ? (
              <div className="space-y-3 mt-4">
                <div className={cn('h-9 w-36 rounded-md animate-pulse', card.highlighted ? 'bg-white/10' : 'bg-slate-100')} />
                <div className={cn('h-4 w-48 rounded animate-pulse', card.highlighted ? 'bg-white/10' : 'bg-slate-100')} />
              </div>
            ) : (
              <div className="mt-5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <p className="text-[28px] leading-none font-semibold tracking-tight tabular-nums">
                    {card.value}
                  </p>
                  {card.showTrend && (
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                        card.highlighted
                          ? 'bg-white/12 text-white'
                          : 'bg-slate-100 text-slate-600'
                      )}
                    >
                      {up ? '↑' : '↓'} {Math.abs(card.change)}%
                    </span>
                  )}
                </div>
                {card.showTrend ? (
                  <p
                    className={cn(
                      'mt-3 text-xs',
                      card.highlighted ? 'text-white/55' : 'text-slate-400'
                    )}
                  >
                    {up ? 'Increased' : 'Down'} by {formatCurrency(card.delta)} from last month
                  </p>
                ) : (
                  <p className="mt-3 text-xs text-slate-400">{card.helperText}</p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
});

export default DashboardStats;
