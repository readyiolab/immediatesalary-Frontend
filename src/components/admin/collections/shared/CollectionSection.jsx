import { cn } from '@/lib/utils';
import { collectionUi } from './collectionUi';

export default function CollectionSection({
  title,
  subtitle,
  actions,
  icon: Icon,
  children,
  className,
  bodyClassName,
  noPad,
}) {
  return (
    <section className={cn(collectionUi.card, className)}>
      {(title || actions) && (
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="flex items-start gap-3 min-w-0">
            {Icon && (
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
                <Icon className="h-4 w-4" strokeWidth={2} />
              </span>
            )}
            <div className="min-w-0">
              {title && <h3 className={collectionUi.sectionTitle}>{title}</h3>}
              {subtitle && <p className={collectionUi.sectionSubtitle}>{subtitle}</p>}
            </div>
          </div>
          {actions && (
            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:justify-end">
              {actions}
            </div>
          )}
        </div>
      )}
      <div className={cn(noPad ? '' : 'p-5', bodyClassName)}>{children}</div>
    </section>
  );
}
