import { Skeleton } from "@/shared/components/feedback/Skeleton";

import { DashboardStatsSkeleton } from "../stats/DashboardStatsSkeleton";
import { MealTrendChartSkeleton } from "../charts/MealTrendChartSkeleton";

export const DashboardContentSkeleton = () => {
  return (
    <div aria-busy="true" aria-label="Loading dashboard" className="space-y-6">
      {/* Dashboard Header Skeleton */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>

        <Skeleton className="h-10 w-48 rounded-theme-md" />
      </div>

      {/* Dashboard Stats Skeleton */}
      <DashboardStatsSkeleton />

      {/* Dashboard Charts Skeleton */}
      <MealTrendChartSkeleton />

      {/* Future Dashboard Components Skeleton */}
      {/* নতুন Dashboard component যোগ হলে তার Skeleton এখানে যুক্ত করবেন */}
    </div>
  );
};
