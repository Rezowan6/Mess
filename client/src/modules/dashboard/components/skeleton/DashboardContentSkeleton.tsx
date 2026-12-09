import { Skeleton } from "@/shared/components/feedback/Skeleton";

export const DashboardContentSkeleton = () => {
  return (
    <div aria-busy="true" aria-label="Loading dashboard" className="space-y-6">
      {/* Page Header */}
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="rounded-theme-lg border border-theme-border bg-theme-card p-5"
          >
            <Skeleton className="mb-4 h-4 w-24" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="mt-3 h-3 w-20" />
          </div>
        ))}
      </div>

      {/* Main Content */}
      <div className="rounded-theme-lg border border-theme-border bg-theme-card p-5">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-28 rounded-theme-md" />
        </div>

        {/* Content Rows */}
        <div className="space-y-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-4"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-36 max-w-full" />
                  <Skeleton className="h-3 w-24 max-w-full" />
                </div>
              </div>

              <Skeleton className="h-5 w-20 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
