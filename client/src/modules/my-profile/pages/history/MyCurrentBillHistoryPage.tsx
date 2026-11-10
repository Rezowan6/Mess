import { useAuthStore } from "@/modules/auth/store/auth.store";
import { useCurrentBill } from "@/modules/current-bill/hooks/useCurrentBill";
import { CURRENT_BILL_MESSAGES } from "@/modules/current-bill/configs/currentBill.messages";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { TableSkeleton } from "@/shared/components/feedback/TableSkeleton";
import { Table } from "@/shared/components/ui/Table";
import { MY_CURRENT_BILL_HISTORY_COLUMNS } from "../../configs/history/myCurrentBillHistory.config";

const MyCurrentBillHistorySkeleton = () => {
  return (
    <TableSkeleton
      rows={5}
      columns={[
        { key: "sl", title: "#", skeleton: "h-4 w-6" },
        {
          key: "month",
          title: "Billing Period",
          skeleton: "h-4 w-28",
        },
        {
          key: "createdAt",
          title: "Created At",
          skeleton: "h-4 w-32",
        },
        {
          key: "amount",
          title: "Amount",
          skeleton: "h-4 w-20",
        },
        {
          key: "paymentMethod",
          title: "Payment Method",
          skeleton: "h-7 w-24 rounded-full",
        },
        {
          key: "status",
          title: "Status",
          skeleton: "h-7 w-20 rounded-full",
        },
      ]}
    />
  );
};

export const MyCurrentBillHistoryPage = () => {
  // Authenticated user
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);

  // Never use a route parameter for the logged-in user's identity
  const userId = user?.id ?? 0;

  const { data, isPending, isError, refetch } = useCurrentBill(userId);

  // Wait for authentication hydration
  if (!isInitialized) {
    return <MyCurrentBillHistorySkeleton />;
  }

  // Authenticated profile should always have a user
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
    return <MyCurrentBillHistorySkeleton />;
  }

  // Error state
  if (isError || !data) {
    const { title, description } = CURRENT_BILL_MESSAGES.error;

    return (
      <ErrorState
        title={title}
        description={description}
        onRetry={() => void refetch()}
      />
    );
  }

  const currentBills = data.data ?? [];

  // Empty state
  if (currentBills.length === 0) {
    const { title, description } = CURRENT_BILL_MESSAGES.empty;

    return <EmptyState title={title} description={description} />;
  }

  // History table
  return (
    <Table
      columns={MY_CURRENT_BILL_HISTORY_COLUMNS}
      data={currentBills}
      message={CURRENT_BILL_MESSAGES}
      rowKey="id"
    />
  );
};
