export function BookSkeleton() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center px-3 py-2.5 sm:px-5 sm:py-3.5">
      {/* Top Bar Skeleton */}
      <div className="w-full max-w-[1720px] flex items-center justify-between mb-2.5">
        <div className="h-11 w-44 rounded-lg skeleton-shimmer border border-[var(--dm-border)]" />
        <div className="flex items-center gap-2">
          <div className="h-9 w-28 rounded-lg skeleton-shimmer border border-[var(--dm-border)]" />
          <div className="h-9 w-9 rounded-lg skeleton-shimmer border border-[var(--dm-border)]" />
          <div className="h-9 w-24 rounded-lg skeleton-shimmer border border-[var(--dm-border)]" />
        </div>
      </div>

      {/* Book Spread Skeleton */}
      <div className="w-full max-w-[1720px] grid grid-cols-1 lg:grid-cols-[360px_20px_1fr] xl:grid-cols-[400px_22px_1fr] rounded-lg border border-[var(--dm-border)] bg-[var(--dm-paper)] book-pages-stack lg:h-[calc(100vh-88px)] min-h-[640px] overflow-hidden">
        {/* Left Page Skeleton */}
        <div className="p-5 space-y-5 border-b lg:border-b-0 border-[var(--dm-border)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg skeleton-shimmer" />
            <div className="space-y-1.5 flex-1">
              <div className="h-3 w-20 rounded skeleton-shimmer" />
              <div className="h-5 w-36 rounded skeleton-shimmer" />
            </div>
          </div>
          <div className="h-64 w-full rounded-lg skeleton-shimmer border border-[var(--dm-border)]" />
          <div className="grid grid-cols-3 gap-2">
            <div className="h-14 rounded-md skeleton-shimmer" />
            <div className="h-14 rounded-md skeleton-shimmer" />
            <div className="h-14 rounded-md skeleton-shimmer" />
          </div>
          <div className="space-y-2">
            <div className="h-3 w-28 rounded skeleton-shimmer" />
            <div className="h-12 w-full rounded-md skeleton-shimmer" />
            <div className="h-12 w-full rounded-md skeleton-shimmer" />
          </div>
        </div>

        {/* Spine */}
        <div className="hidden lg:block" style={{ background: 'var(--dm-spine)' }} />

        {/* Right Page Skeleton */}
        <div className="p-7 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[var(--dm-border)]">
            <div className="space-y-2">
              <div className="h-3 w-32 rounded skeleton-shimmer" />
              <div className="h-8 w-64 rounded skeleton-shimmer" />
            </div>
            <div className="flex gap-2">
              <div className="h-8 w-24 rounded-lg skeleton-shimmer" />
              <div className="h-8 w-24 rounded-lg skeleton-shimmer" />
            </div>
          </div>

          <div className="space-y-3">
            <div className="h-5 w-44 rounded skeleton-shimmer" />
            <div className="h-10 w-full rounded-lg skeleton-shimmer" />
            <div className="h-14 w-full rounded-lg skeleton-shimmer" />
            <div className="h-14 w-full rounded-lg skeleton-shimmer" />
          </div>

          <div className="space-y-2">
            <div className="h-5 w-40 rounded skeleton-shimmer" />
            <div className="h-32 w-full rounded-lg skeleton-shimmer" />
          </div>
        </div>
      </div>
    </div>
  );
}
