import { useEffect, useState } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { NotificationItem } from "../components/NotificationItem";
import { NotificationSkeleton } from "../components/NotificationSkeleton";
import { useNotifications } from "../hooks/useNotifications";

const PAGE_SIZE = 10;

export const NotificationPage = () => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const [page, setPage] = useState(1);
  const { data, isPending, isError, isFetching, refetch } = useNotifications({
    page,
    limit: PAGE_SIZE,
  });

  // A page number from one tenant/session must never carry into another context.
  useEffect(() => {
    setPage(1);
  }, [tenantId, mealSessionId]);

  const notifications = data?.data ?? [];
  const meta = data?.meta;
  const calculatedTotalPages = Math.ceil((meta?.total ?? notifications.length) / (meta?.limit ?? PAGE_SIZE));
  const totalPages = Math.max(1, meta?.totalPages ?? calculatedTotalPages);
  const canGoPrevious = page > 1;
  const canGoNext = page < totalPages;

  const renderContent = () => {
    if (!tenantId || !mealSessionId) {
      return (
        <EmptyState
          title="Select a Mess and Meal Session"
          description="Choose an active mess and meal session to view notifications."
        />
      );
    }

    if (isPending) {
      return <NotificationSkeleton />;
    }

    if (isError && !data) {
      return (
        <ErrorState
          title="Failed to Load Notifications"
          description="Unable to fetch your notifications. Please try again."
          onRetry={() => void refetch()}
        />
      );
    }

    if (notifications.length === 0) {
      return (
        <EmptyState
          title="No Notifications Yet"
          description="You are all caught up. New updates from your mess will appear here."
        />
      );
    }

    return (
      <>
        <div aria-busy={isFetching} className="divide-y divide-theme-border">
          {notifications.map((item) => (
            <NotificationItem key={item.id} notification={item} />
          ))}
        </div>

        {totalPages > 1 && (
          <nav
            aria-label="Notification pagination"
            className="flex items-center justify-between gap-3 border-t border-theme-border pt-4"
          >
            <p className="text-sm text-theme-text-muted" aria-live="polite">
              Page {page} of {totalPages}
              {typeof meta?.total === "number" ? ` · ${meta.total} notifications` : ""}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={!canGoPrevious || isFetching}
                className="rounded-theme-md border border-theme-border px-3 py-2 text-sm text-theme-text transition-colors hover:bg-theme-card-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={!canGoNext || isFetching}
                className="rounded-theme-md border border-theme-border px-3 py-2 text-sm text-theme-text transition-colors hover:bg-theme-card-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary"
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </>
    );
  };

  return (
    <ManagementPage
      title="Notifications"
      description="View your latest mess notifications and updates."
    >
      {renderContent()}
    </ManagementPage>
  );
};
