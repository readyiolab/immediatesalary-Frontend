import { CalendarDays } from 'lucide-react';
import { cn } from '@/lib/utils';
import { collectionUi, formatCollectionsDate } from './collectionUi';

export default function CollectionPageHeader({
  title = 'Collections',
  subtitle = 'Monitor overdue accounts, promises to pay, and settlement workflows.',
  actions,
  showDate = true,
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className={collectionUi.pageTitle}>{title}</h1>
        {subtitle && <p className={collectionUi.pageSubtitle}>{subtitle}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {showDate && (
          <div
            className={cn(
              'inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13px] text-[#64748B] shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
            )}
          >
            <CalendarDays className="h-3.5 w-3.5 text-[#4F46E5]" />
            <span className="font-medium text-[#0F172A]">{formatCollectionsDate()}</span>
          </div>
        )}
        {actions}
      </div>
    </div>
  );
}
