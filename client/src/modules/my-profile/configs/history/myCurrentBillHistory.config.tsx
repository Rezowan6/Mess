import type { TableColumn } from "@/shared/components/ui/Table";

import { Badge } from "@/shared/components/ui/Badge";
import { formatTaka } from "@/shared/utils/format.utils";
import { formatMonthName } from "@/shared/utils/date.utils";
import {
  formatStatusLabel,
  getStatusBadgeVariant,
} from "@/shared/utils/status.utils";

import type { ICurrentBill } from "@/modules/current-bill/types/currentBill.types";
import { DateTimeCell } from "@/shared/components/ui/DateCell";

export const MY_CURRENT_BILL_HISTORY_COLUMNS: TableColumn<ICurrentBill>[] = [
  {
    key: "sl",
    title: "#",
    render: (_, index) => index + 1,
  },
  {
    key: "month",
    title: "Billing Period",
    render: (bill) => (
      <span className="font-medium">
        {formatMonthName(bill.month)} {bill.year}
      </span>
    ),
  },
  {
    key: "createdAt",
    title: "Created At",
    render: (bill) => <DateTimeCell date={bill.createdAt} />,
  },
  {
    key: "amount",
    title: "Amount",
    align: "right",
    render: (bill) => (
      <span className="font-semibold tabular-nums">
        {formatTaka(bill.amount)}
      </span>
    ),
  },
  {
    key: "paymentMethod",
    title: "Payment Method",
    render: (bill) => (
      <Badge size="sm" variant="soft-secondary">
        {bill.paymentMethod || "—"}
      </Badge>
    ),
  },
  {
    key: "status",
    title: "Status",
    render: (bill) => (
      <Badge size="sm" variant={getStatusBadgeVariant(bill.status)}>
        {formatStatusLabel(bill.status)}
      </Badge>
    ),
  },
];
