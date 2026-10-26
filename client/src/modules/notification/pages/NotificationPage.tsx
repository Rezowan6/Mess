import { useState } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { Pagination } from "@/shared/components/ui/Pagination";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { NotificationItem } from "../components/NotificationItem";
import { NotificationSkeleton } from "../components/NotificationSkeleton";
import { PushNotificationSettings } from "../components/PushNotificationSettings";
import { useNotifications } from "../hooks/useNotifications";

const PAGE_SIZE = 10;

interface PaginationState {
  tenantId: number | undefined;
  mealSessionId: number | undefined;
  page: number;
}

export const NotificationPage = () => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const [pagination, setPagination] = useState<PaginationState>({
    tenantId,
    mealSessionId,
    page: 1,
  });

  // Derive the page from the active context so a tenant or session change
  // never requests a stale page, and no effect is needed to reset it.
  const page =
    pagination.tenantId === tenantId &&
    pagination.mealSessionId === mealSessionId
      ? pagination.page
      : 1;

  const setPage = (nextPage: number) =>
    setPagination({ tenantId, mealSessionId, page: nextPage });

  const { data, isPending, isError, isFetching, refetch } = useNotifications({
    page,
    limit: PAGE_SIZE,
  });

  const notifications = data?.data ?? [];
  const totalPages = Math.max(1, data?.meta?.totalPages ?? 1);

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
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        )}
      </>
    );
  };

  return (
    <ManagementPage
      title="Notifications"
      description="View your latest mess notifications and updates."
    >
      {/* Only a slim prompt, and only while push is not enabled */}
      <PushNotificationSettings variant="banner" />

      {renderContent()}
    </ManagementPage>
  );
};
