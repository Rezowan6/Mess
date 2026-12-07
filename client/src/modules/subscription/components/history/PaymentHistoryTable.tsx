import { Table } from "@/shared/components/ui/Table";
import { paymentColumns } from "@/modules/payment/configs/payment.columns";
import { usePaymentsBySubscription } from "@/modules/payment/hooks/usePaymentsBySubscription";

interface Props {
  subscriptionId: number;
}

export const PaymentHistoryTable = ({ subscriptionId }: Props) => {
  const { data, isPending, isError, refetch } =
    usePaymentsBySubscription(subscriptionId);

  return (
    <Table
      columns={paymentColumns}
      data={data?.data ?? []}
      loading={isPending}
      error={isError}
      refetch={refetch}
      message={{
        empty: {
          title: "No Payments Found",
          description:
            "No payment has been recorded for this subscription yet.",
        },
        error: {
          title: "Unable to Load Payments",
          description: "Payment history could not be loaded.",
        },
      }}
    />
  );
};
