import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { RecentPaymentTable } from "../components/RecentPaymentTable";
import { usePayments } from "../hooks/usePayments";

export const PaymentHistoryPage = () => {
  const { data, isPending, isError, refetch } = usePayments();

  const payments = data?.data ?? [];
  return (
    <ManagementPage
      title="Payment History"
      description="View all subscription payments and transaction details."
    >
      <RecentPaymentTable
        payments={payments}
        loading={isPending}
        error={isError}
        refetch={refetch}
      />
    </ManagementPage>
  );
};
