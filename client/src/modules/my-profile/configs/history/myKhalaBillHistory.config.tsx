import type { TableColumn } from "@/shared/components/ui/Table";

import { Badge } from "@/shared/components/ui/Badge";
import { DateTimeCell } from "@/shared/components/ui/DateCell";

import type { IKhalaBill } from "@/modules/khala-bill/types/khalaBill.types";

import { formatMonthName } from "@/shared/utils/date.utils";
import { formatTaka } from "@/shared/utils/format.utils";
import {
  formatStatusLabel,
  getStatusBadgeVariant,
} from "@/shared/utils/status.utils";

export const MY_KHALA_BILL_HISTORY_COLUMNS: TableColumn<IKhalaBill>[] = [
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
