import { Table } from "@/shared/components/ui/Table";

import { paymentHistoryColumns } from "../configs/paymentHistory.columns";

const payments = [
  {
    id: "TXN-1001",
    date: "01 Aug 2026",
    amount: "৳299",
    gateway: "bKash",
    status: "success",
  },
];

export const PaymentHistoryTable = () => {
  return <Table columns={paymentHistoryColumns} data={payments} />;
};
