import { Badge } from "@/shared/components/ui/Badge";
import type { TableColumn } from "@/shared/components/ui/Table";
import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
import { formatCurrency } from "@/shared/utils/currency";
import { formatDateTime } from "@/shared/utils/time";
import { formatStatusLabel } from "@/shared/utils/status.utils";

import {
  SettlementActions,
  type SettlementActionMode,
} from "../components/SettlementActions";
import type { ISettlement, SettlementStatus } from "../types/settlement.types";

const STATUS_VARIANTS: Record<
  SettlementStatus,
  | "soft-success"
  | "soft-warning"
  | "soft-error"
  | "soft-info"
  | "soft-secondary"
> = {
  PENDING: "soft-warning",
  PAID: "soft-success",
  AWAITING_CONFIRMATION: "soft-secondary",
  COMPLETED: "soft-success",
  CANCELLED: "soft-error",
  DISPUTED: "soft-error",
  EXPIRED: "soft-info",
};

interface Props {
  onEdit: (settlement: ISettlement) => void;
  onView: (settlement: ISettlement) => void;
  onStatusAction: (settlement: ISettlement, mode: SettlementActionMode) => void;
  onDispute: (settlement: ISettlement) => void;
}

export const getSettlementColumns = ({
  onEdit,
  onView,
  onStatusAction,
  onDispute,
}: Props): TableColumn<ISettlement>[] => [
  {
    key: "member",
    title: "Member",
    sticky: true,
    render: (settlement) => (
      <button
        type="button"
        onClick={() => onView(settlement)}
        className="flex items-center gap-2 rounded-theme-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-brand"
        aria-label={`View Settlement #${settlement.id}`}
      >
        <MemberAvatar
          name={settlement.member?.name}
          avatar={settlement.member?.avatar}
        />
        <Badge size="sm" variant="soft-secondary">
          Attempt {settlement.attemptNumber}
        </Badge>
      </button>
    ),
  },
  {
    key: "parties",
    title: "Payer → Payee",
    render: (settlement) => (
      <div className="min-w-36">
        <p className="text-sm text-theme-text">
          {settlement.payer?.name ?? `#${settlement.payerId}`}
        </p>
        <p className="text-xs text-theme-text-muted">
          → {settlement.payee?.name ?? `#${settlement.payeeId}`}
        </p>
      </div>
    ),
  },
  {
    key: "amount",
    title: "Amount",
    align: "right",
    render: (settlement) => (
      <span className="font-semibold tabular-nums">
        {formatCurrency(Number(settlement.amount), settlement.currency)}
      </span>
    ),
  },
  {
    key: "paymentMethod",
    title: "Payment Method",
    align: "center",
    render: (settlement) => (
      <Badge variant="soft-secondary" size="sm">
        {settlement.paymentMethod}
      </Badge>
    ),
  },
  {
    key: "status",
    title: "Status",
    align: "center",
    render: (settlement) => (
      <Badge variant={STATUS_VARIANTS[settlement.status]} size="sm">
        {formatStatusLabel(settlement.status)}
      </Badge>
    ),
  },
  {
    key: "createdAt",
    title: "Created",
    align: "center",
    render: (settlement) => (
      <span className="text-xs text-theme-text-muted">
        {formatDateTime(settlement.createdAt)}
      </span>
    ),
  },
  {
    key: "actions",
    title: "Actions",
    className: "w-36",
    render: (settlement) => (
      <SettlementActions
        settlement={settlement}
        onEdit={onEdit}
        onStatusAction={onStatusAction}
        onDispute={onDispute}
      />
    ),
  },
];
