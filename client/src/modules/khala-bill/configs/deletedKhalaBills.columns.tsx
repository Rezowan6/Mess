import { Badge } from "@/shared/components/ui/Badge";
import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
import type { TableColumn } from "@/shared/components/ui/Table";
import { formatMonthName } from "@/shared/utils/date.utils";
import { formatTaka } from "@/shared/utils/format.utils";
import { formatDateTime } from "@/shared/utils/time";
import { DeletedKhalaBillAction } from "../components/DeletedKhalaBillAction";
import type { IKhalaBill } from "../types/khalaBill.types";
export const useDeletedKhalaBillsColumns = (): TableColumn<IKhalaBill>[] => [
  { key: "member", title: "Member", render: (b) => <MemberAvatar name={b.member?.name ?? "Member #" + b.userId} avatar={b.member?.avatar} /> },
  { key: "amount", title: "Amount", render: (b) => formatTaka(Number(b.amount)) },
  { key: "period", title: "Billing Month", render: (b) => formatMonthName(b.month) + " " + b.year },
  { key: "status", title: "Status", render: (b) => <Badge size="sm" variant="soft-secondary">{b.status.replaceAll("_", " ")}</Badge> },
  { key: "deletedAt", title: "Deleted At", render: (b) => b.deletedAt ? formatDateTime(b.deletedAt) : "—" },
  { key: "actions", title: "Actions", render: (b) => <DeletedKhalaBillAction khalaBill={b} /> },
];
