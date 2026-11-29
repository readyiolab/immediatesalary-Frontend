export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="rounded-lg border bg-white overflow-hidden animate-pulse">
      <div className="bg-slate-50 h-10" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 p-3 border-t">
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className="h-4 flex-1 bg-slate-50 rounded" />
          ))}
        </div>
      ))}
    </div>
  );
}
