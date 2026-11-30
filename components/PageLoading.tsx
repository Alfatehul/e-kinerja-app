import LoadingSpinner from "./LoadingSpinner";

export default function PageLoading() {
  return (
    <div
      aria-label="Memuat halaman"
      aria-live="polite"
      aria-busy="true"
      role="status"
      className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-12"
    >
      {/* Centered Loading Indicator Pill */}
      <div className="flex items-center justify-center py-2">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-[#DCE6DF] bg-white/90 px-4 py-2 shadow-sm backdrop-blur-sm">
          <LoadingSpinner size="sm" color="brand" />
          <span className="text-xs font-semibold text-[#0B5B35] tracking-wide">
            Memuat data...
          </span>
        </div>
      </div>

      {/* Page Header Skeleton */}
      <div className="space-y-3">
        <div className="relative h-3 w-28 overflow-hidden rounded-full bg-[#E5ECE7]">
          <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/60 to-transparent animate-shimmer" />
        </div>
        <div className="relative h-8 w-72 overflow-hidden rounded-xl bg-[#E5ECE7]">
          <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/60 to-transparent animate-shimmer" />
        </div>
        <div className="relative h-4 w-96 max-w-full overflow-hidden rounded-full bg-[#EDF3EF]">
          <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/60 to-transparent animate-shimmer" />
        </div>
      </div>

      {/* Stat Cards Skeleton */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="relative overflow-hidden rounded-2xl border border-[#DCE6DF] bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-24 rounded-full bg-[#EDF3EF]" />
              <div className="h-8 w-8 rounded-xl bg-[#EDF3EF]" />
            </div>
            <div className="mt-4 h-7 w-16 rounded-lg bg-[#E5ECE7]" />
            <div className="mt-2 h-2.5 w-32 rounded-full bg-[#EDF3EF]" />
            <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
          </div>
        ))}
      </div>

      {/* Table / Content Skeleton */}
      <div className="overflow-hidden rounded-2xl border border-[#DCE6DF] bg-white shadow-sm">
        {/* Table Header Filter Skeleton */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EDF2EE] bg-[#F8FBF8] p-5">
          <div className="space-y-2">
            <div className="h-5 w-48 rounded-lg bg-[#E5ECE7]" />
            <div className="h-3 w-72 rounded-full bg-[#EDF3EF]" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-24 rounded-xl bg-[#E5ECE7]" />
            <div className="h-9 w-32 rounded-xl bg-[#E5ECE7]" />
          </div>
        </div>

        {/* Table Rows Skeleton */}
        <div className="divide-y divide-[#EDF2EE] p-2 sm:p-4">
          {[1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              className="relative flex items-center justify-between gap-4 overflow-hidden rounded-xl p-4 transition-colors"
            >
              <div className="flex items-center gap-3.5 flex-1 min-w-0">
                <div className="h-9 w-9 shrink-0 rounded-xl bg-[#E5ECE7]" />
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="h-4 w-3/5 rounded bg-[#E5ECE7]" />
                  <div className="h-3 w-2/5 rounded-full bg-[#EDF3EF]" />
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-6">
                <div className="h-4 w-20 rounded bg-[#EDF3EF]" />
                <div className="h-6 w-24 rounded-full bg-[#EDF3EF]" />
                <div className="h-8 w-16 rounded-xl bg-[#E5ECE7]" />
              </div>
              <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/50 to-transparent animate-shimmer" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
