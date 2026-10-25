import { Badge } from "@/shared/components/ui/Badge";
import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
import type { TableColumn } from "@/shared/components/ui/Table";
import { formatMonthName } from "@/shared/utils/date.utils";
import { formatTaka } from "@/shared/utils/format.utils";
import { formatDateTime } from "@/shared/utils/time";
import { DeletedKhalaBillAction } from "../components/DeletedKhalaBillAction";
import type { IKhalaBill } from "../types/khalaBill.types";
import { formatStatusLabel, getStatusBadgeVariant } from "@/shared/utils/status.utils";


export const useDeletedKhalaBillsColumns = (): TableColumn<IKhalaBill>[] => [
  { key: "member", title: "Member", render: (bill) => <MemberAvatar name={bill.member?.name ?? `Member #${bill.userId}`} avatar={bill.member?.avatar} /> },
  { key: "amount", title: "Amount", render: (bill) => formatTaka(Number(bill.amount)) },
  { key: "period", title: "Billing Month", render: (bill) => `${formatMonthName(bill.month)} ${bill.year}` },
  { key: "status", title: "Status", render: (bill) => <Badge size="sm" variant={getStatusBadgeVariant(bill.status)}>{formatStatusLabel(bill.status)}</Badge> },
  { key: "deletedAt", title: "Deleted At", render: (bill) => bill.deletedAt ? formatDateTime(bill.deletedAt) : "—" },
  { key: "actions", title: "Actions", render: (bill) => <DeletedKhalaBillAction khalaBill={bill} /> },
];
