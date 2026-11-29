import { cn } from '@/lib/utils';
import { collectionUi } from './collectionUi';

const TONE_VALUE = {
  default: 'text-[#0F172A]',
  success: 'text-[#059669]',
  warning: 'text-[#D97706]',
  danger: 'text-[#DC2626]',
  info: 'text-[#2563EB]',
  indigo: 'text-[#4F46E5]',
};

const TONE_WELL = {
  default: 'bg-slate-100 text-slate-600',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
  info: 'bg-blue-50 text-blue-700',
  indigo: 'bg-indigo-50 text-indigo-700',
};

export default function CollectionKpiGrid({ items = [], className, columns = 5 }) {
  const grid =
    columns === 6
      ? collectionUi.kpiGrid6
      : columns === 3
        ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
        : collectionUi.kpiGrid;

  return (
    <div className={cn(grid, className)}>
      {items.map((item) => {
        const tone = item.tone || 'default';
        const clickable = typeof item.onClick === 'function';
        const Icon = item.icon;
        const classNameCell = cn(
          collectionUi.kpiCell,
          clickable &&
            'w-full text-left cursor-pointer hover:border-[#4F46E5]/30 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/40'
        );

        const body = (
          <>
            <div className="flex items-start justify-between gap-3">
              <p className={cn(collectionUi.kpiLabel, 'min-w-0 flex-1 line-clamp-2')}>{item.label}</p>
              {Icon && (
                <span className={cn(collectionUi.kpiIconWell, TONE_WELL[tone])}>
                  <Icon className="h-4 w-4" strokeWidth={2} />
                </span>
              )}
            </div>
            <p className={cn(collectionUi.kpiValue, TONE_VALUE[tone], 'min-w-0 break-words')}>
              {item.value}
            </p>
            {item.hint != null && item.hint !== '' && (
              <p
                className={cn(
                  collectionUi.kpiHint,
                  clickable && 'underline-offset-2 group-hover:underline'
                )}
              >
                {item.hint}
                {clickable && !String(item.hint).toLowerCase().includes('view') ? ' · View' : ''}
              </p>
            )}
          </>
        );

        if (clickable) {
          return (
            <button
              key={item.key || item.label}
              type="button"
              onClick={item.onClick}
              className={cn(classNameCell, 'group')}
            >
              {body}
            </button>
          );
        }

        return (
          <div key={item.key || item.label} className={classNameCell}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
