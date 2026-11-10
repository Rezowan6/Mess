import { TableSkeleton } from "@/shared/components/feedback/TableSkeleton";

export const MyKhalaBillHistorySkeleton = () => {
  return (
    <TableSkeleton
      rows={5}
      columns={[
        {
          key: "sl",
          title: "#",
          skeleton: "h-4 w-6",
        },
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
