import { Inbox } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export default function CollectionEmptyState({
  icon: Icon = Inbox,
  title,
  description,
  loading,
  className,
}) {
  if (loading) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center py-16 gap-3 text-[#64748B]',
          className
        )}
      >
        <Spinner className="w-6 h-6 text-[#4F46E5]" />
        <p className="text-sm">Loading…</p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-14 px-6 text-center',
        className
      )}
    >
      <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
        <Icon className="w-5 h-5 text-[#94A3B8]" strokeWidth={1.75} />
      </span>
      <p className="text-sm font-semibold text-[#0F172A]">{title}</p>
      {description && (
        <p className="text-[13px] text-[#64748B] mt-1.5 max-w-md leading-relaxed">{description}</p>
      )}
    </div>
  );
}
