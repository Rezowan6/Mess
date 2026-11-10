import { useAuthStore } from "@/modules/auth/store/auth.store";
import { useKhalaBill } from "@/modules/khala-bill/hooks/useKhalaBill";
import { KHALA_BILL_MESSAGES } from "@/modules/khala-bill/configs/khalaBill.messages";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { Table } from "@/shared/components/ui/Table";

import { MY_KHALA_BILL_HISTORY_COLUMNS } from "../../configs/history/myKhalaBillHistory.config";
import { MyKhalaBillHistorySkeleton } from "../../components/skeleton/MyKhalaBillHistorySkeleton";

export const MyKhalaBillHistoryPage = () => {
  // Authenticated user
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);

  // Always use authenticated user's ID
  const userId = user?.id ?? 0;

  const { data, isPending, isError, refetch } = useKhalaBill(userId);

  // Wait for authentication hydration
  if (!isInitialized) {
    return <MyKhalaBillHistorySkeleton />;
  }

  // User unavailable
  if (!userId) {
    return (
      <EmptyState
        title="Profile Not Available"
        description="Unable to identify your account. Please sign in again."
      />
    );
  }

  // Loading state
  if (isPending) {
    return <MyKhalaBillHistorySkeleton />;
  }

  // Error state
  if (isError || !data) {
    const { title, description } = KHALA_BILL_MESSAGES.error;

    return (
      <ErrorState
        title={title}
        description={description}
        onRetry={() => void refetch()}
      />
    );
  }

  const khalaBills = data.data ?? [];

  // Empty state
  if (khalaBills.length === 0) {
    const { title, description } = KHALA_BILL_MESSAGES.memberNotFound;

    return <EmptyState title={title} description={description} />;
  }

  // Read-only history table
  return (
    <Table
      columns={MY_KHALA_BILL_HISTORY_COLUMNS}
      data={khalaBills}
      message={KHALA_BILL_MESSAGES}
      rowKey="id"
    />
  );
};
