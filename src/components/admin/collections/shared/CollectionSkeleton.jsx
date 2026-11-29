import { cn } from '@/lib/utils';

export function CollectionSkeletonBlock({ className }) {
  return <div className={cn('coll-skeleton', className)} aria-hidden />;
}

export default function CollectionSkeleton({ variant = 'dashboard' }) {
  if (variant === 'kpi') {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="coll-card rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
            <CollectionSkeletonBlock className="h-3 w-24" />
            <CollectionSkeletonBlock className="h-8 w-28" />
            <CollectionSkeletonBlock className="h-3 w-20" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="coll-card rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <CollectionSkeletonBlock className="h-3 w-40" />
        </div>
        <div className="divide-y divide-[#E2E8F0] p-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex gap-4 px-2 py-3">
              <CollectionSkeletonBlock className="h-4 w-32" />
              <CollectionSkeletonBlock className="h-4 w-20" />
              <CollectionSkeletonBlock className="h-4 w-24" />
              <CollectionSkeletonBlock className="h-4 flex-1" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading collections">
      <CollectionSkeleton variant="kpi" />
      <CollectionSkeleton variant="table" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CollectionSkeletonBlock className="h-48 w-full rounded-xl" />
        <CollectionSkeletonBlock className="h-48 w-full rounded-xl" />
      </div>
    </div>
  );
}
