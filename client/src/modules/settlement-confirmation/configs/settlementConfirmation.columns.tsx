import { Eye } from "lucide-react";

import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button";
import type { TableColumn } from "@/shared/components/ui/Table";
import { formatDateTime } from "@/shared/utils/time";

import type { ISettlementConfirmationRecord } from "../types/settlementConfirmation.types";
import {
  formatSettlementConfirmationAction,
  formatSettlementConfirmationStatus,
  getSettlementConfirmationActionVariant,
  getSettlementConfirmationStatusVariant,
} from "../utils/settlementConfirmation.utils";

interface SettlementConfirmationColumnsOptions {
  onViewHistory: (settlementId: string) => void;
}

export const getSettlementConfirmationColumns = ({
  onViewHistory,
}: SettlementConfirmationColumnsOptions): TableColumn<ISettlementConfirmationRecord>[] => [
  {
    key: "settlementId",
    title: "Settlement",
    sticky: true,
    render: (record) => (
      <span className="font-semibold">#{record.settlementId}</span>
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
    hideOnMobile: true,
    render: (record) => record.partyRole,
  },
  {
    key: "createdAt",
    title: "Submitted",
    hideOnMobile: true,
    render: (record) => formatDateTime(record.createdAt),
  },
  {
    key: "history",
    title: "History",
    align: "right",
    render: (record) => (
      <Button
        type="button"
        variant="ghost"
        leftIcon={<Eye size={16} />}
        onClick={() => onViewHistory(record.settlementId)}
      >
        View
      </Button>
    ),
  },
];
