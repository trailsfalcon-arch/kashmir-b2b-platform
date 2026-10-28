/**
 * Skeleton placeholders shaped like the content they stand in for.
 * They remove the layout jump a centred spinner causes when data resolves.
 */
export function Skeleton({ className = '', style }) {
  return <div className={`skeleton ${className}`} style={style} aria-hidden="true" />;
}

export function SkeletonStatRow({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card card-static p-5 space-y-4" style={{ minHeight: 150 }}>
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonList({ rows = 5 }) {
  return (
    <div className="card card-static divide-y divide-[var(--border)]" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 p-4">
          <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 3 }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card card-static overflow-hidden flex flex-col lg:flex-row">
          <Skeleton className="lg:w-[190px] h-40 lg:h-auto rounded-none" />
          <div className="flex-1 p-5 space-y-3">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-3 w-1/4" />
            <Skeleton className="h-16 w-full" />
          </div>
          <div className="p-5 space-y-3 lg:w-[200px]">
            <Skeleton className="h-8 w-28 ml-auto" />
            <Skeleton className="h-10 w-32 ml-auto rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}
