import { Skeleton } from "@/shared/components/feedback/Skeleton";

export const ConfirmationHistorySkeleton = () => (
  <div
    role="status"
    aria-busy="true"
    aria-label="Loading confirmation history"
    className="space-y-6"
  >
    <Skeleton className="h-24 rounded-theme-lg" />

    <Skeleton className="h-16 rounded-theme-lg" />

    <div className="space-y-4">
      <Skeleton className="h-28 rounded-theme-lg" />
      <Skeleton className="h-28 rounded-theme-lg" />
    </div>
  </div>
);
