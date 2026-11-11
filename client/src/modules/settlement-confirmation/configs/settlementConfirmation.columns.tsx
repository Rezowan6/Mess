import { Badge } from "@/shared/components/ui/Badge";
import type { TableColumn } from "@/shared/components/ui/Table";
import { formatDateTime } from "@/shared/utils/time";

import type { ISettlementConfirmationRecord } from "../types/settlementConfirmation.types";
import {
  formatSettlementConfirmationAction,
  formatSettlementConfirmationStatus,
  getSettlementConfirmationActionVariant,
  getSettlementConfirmationStatusVariant,
} from "../utils/settlementConfirmation.utils";
import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
interface Props {
  onViewHistory: (settlementId: string) => void;
}

export const getSettlementConfirmationColumns = ({
  onViewHistory,
}: Props): TableColumn<ISettlementConfirmationRecord>[] => [
  {
    key: "settlementId",
    title: "Settlement",
    sticky: true,
    render: (record) => (
      <button
        type="button"
        onClick={() => onViewHistory(record.settlementId)}
        aria-label={`View confirmation history for ${record.user?.name ?? "member"}`}
        className="inline-flex rounded-theme-md text-left transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-brand focus-visible:ring-offset-2"
      >
        <MemberAvatar name={record.user?.name} avatar={record.user?.avatar} />
      </button>
    ),
  },
  {
    key: "action",
    title: "Action",
    render: (record) => (
      <Badge
        variant={getSettlementConfirmationActionVariant(record.action)}
        size="sm"
      >
        {formatSettlementConfirmationAction(record.action)}
      </Badge>
    ),
  },
  {
    key: "status",
    title: "Status",
    render: (record) => (
      <Badge
        variant={getSettlementConfirmationStatusVariant(record.status)}
        size="sm"
      >
        {formatSettlementConfirmationStatus(record.status)}
      </Badge>
    ),
  },
  {
    key: "partyRole",
    title: "Role",
    render: (record) => record.partyRole,
  },
  {
    key: "createdAt",
    title: "Submitted",
    render: (record) => formatDateTime(record.createdAt),
  },
];
