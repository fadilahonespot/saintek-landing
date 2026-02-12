/**
 * Skeleton Loader Components
 * Reusable skeleton loaders untuk berbagai use cases
 */

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-pulse">
      <div className="flex items-center gap-4 mb-4">
        <div className="w-12 h-12 rounded-lg bg-slate-200" />
        <div className="flex-1">
          <div className="h-5 bg-slate-200 rounded w-3/4 mb-2" />
          <div className="h-4 bg-slate-200 rounded w-1/2" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <div className="h-6 bg-slate-200 rounded w-1/4 animate-pulse" />
      </div>
      <div className="divide-y divide-slate-200">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="p-4 animate-pulse">
            <div className="flex items-center gap-4">
              <div className="h-4 bg-slate-200 rounded w-12" />
              <div className="flex-1">
                <div className="h-4 bg-slate-200 rounded w-3/4 mb-2" />
                <div className="h-3 bg-slate-200 rounded w-1/2" />
              </div>
              <div className="h-6 bg-slate-200 rounded w-20" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonList({ items = 3 }: { items?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-pulse">
          <div className="h-6 bg-slate-200 rounded w-3/4 mb-3" />
          <div className="h-4 bg-slate-200 rounded w-full mb-2" />
          <div className="h-4 bg-slate-200 rounded w-5/6" />
          <div className="flex items-center gap-2 mt-4">
            <div className="h-4 bg-slate-200 rounded w-24" />
            <div className="h-4 bg-slate-200 rounded w-32" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonStats() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-pulse">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-lg bg-slate-200" />
            <div className="flex-1">
              <div className="h-4 bg-slate-200 rounded w-24 mb-2" />
              <div className="h-8 bg-slate-200 rounded w-16" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonForm() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-pulse">
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i}>
            <div className="h-4 bg-slate-200 rounded w-24 mb-2" />
            <div className="h-10 bg-slate-200 rounded w-full" />
          </div>
        ))}
        <div className="h-10 bg-slate-200 rounded w-32 mt-6" />
      </div>
    </div>
  );
}

export function SkeletonPage() {
  return (
    <div className="space-y-6">
      <div className="animate-pulse">
        <div className="h-8 bg-slate-200 rounded w-64 mb-2" />
        <div className="h-4 bg-slate-200 rounded w-96" />
      </div>
      <SkeletonStats />
      <SkeletonList items={5} />
    </div>
  );
}

export function SkeletonProfile() {
  return (
    <div className="space-y-6">
      {/* Header skeleton */}
      <div className="flex items-center justify-between mb-8">
        <div className="animate-pulse">
          <div className="h-9 bg-slate-200 rounded w-48 mb-2" />
          <div className="h-5 bg-slate-200 rounded w-64" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-10 bg-slate-200 rounded w-32 animate-pulse" />
          <div className="h-10 bg-slate-200 rounded w-36 animate-pulse" />
        </div>
      </div>

      {/* Profile header card skeleton */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6 shadow-sm animate-pulse">
        <div className="flex items-start gap-6">
          <div className="w-24 h-24 rounded-full bg-slate-200" />
          <div className="flex-1">
            <div className="h-8 bg-slate-200 rounded w-48 mb-2" />
            <div className="h-5 bg-slate-200 rounded w-32 mb-4" />
            <div className="flex items-center gap-4">
              <div className="h-6 bg-slate-200 rounded w-20" />
              <div className="h-6 bg-slate-200 rounded w-24" />
            </div>
          </div>
        </div>
      </div>

      {/* Two column grid skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Informasi Pribadi skeleton */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-pulse">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-5 h-5 bg-slate-200 rounded" />
            <div className="h-6 bg-slate-200 rounded w-40" />
          </div>
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-5 h-5 bg-slate-200 rounded mt-0.5" />
                <div className="flex-1">
                  <div className="h-4 bg-slate-200 rounded w-24 mb-1" />
                  <div className="h-5 bg-slate-200 rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Informasi Akademik skeleton */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-pulse">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-5 h-5 bg-slate-200 rounded" />
            <div className="h-6 bg-slate-200 rounded w-44" />
          </div>
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-5 h-5 bg-slate-200 rounded mt-0.5" />
                <div className="flex-1">
                  <div className="h-4 bg-slate-200 rounded w-28 mb-1" />
                  <div className="h-5 bg-slate-200 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Stats skeleton */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-pulse">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="h-4 bg-slate-200 rounded w-20 mb-1" />
                <div className="h-9 bg-slate-200 rounded w-16" />
              </div>
              <div className="w-12 h-12 rounded-lg bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
