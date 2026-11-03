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

export const settlementConfirmationHistoryColumns: TableColumn<ISettlementConfirmationRecord>[] =
  [
    {
      key: "user",
      title: "Member",
      render: (record) => (
        <div>
          <p className="font-medium">{record.user?.name ?? "Unknown member"}</p>
          <p className="text-xs text-theme-text-muted">
            {record.user?.email ?? "—"}
          </p>
        </div>
      ),
    },
    {
      key: "partyRole",
      title: "Role",
      render: (record) => record.partyRole,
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
      key: "note",
      title: "Details",
      wrap: true,
      render: (record) => record.note ?? "—",
    },
    {
      key: "createdAt",
      title: "Submitted",
      hideOnMobile: true,
      render: (record) => formatDateTime(record.createdAt),
    },
  ];
