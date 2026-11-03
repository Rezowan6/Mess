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
import { ActionLink } from "@/shared/components/ui/ActionLink";
import { ROUTES } from "@/shared/constants/routes";
import { PERMISSIONS } from "@/shared/constants/permissions";

export const getSettlementConfirmationColumns =
  (): TableColumn<ISettlementConfirmationRecord>[] => [
    {
      key: "settlementId",
      title: "Settlement",
      sticky: true,
      render: (record) => (
        <ActionLink
          to={`${ROUTES.SETTLEMENT_CONFIRMATION}/history/${record.settlementId}`}
          state={record}
          permission={PERMISSIONS.SETTLEMENT_CREATE}
          onDenied="plain"
          showIcon={false}
          showHoverBorder={false}
        >
          <MemberAvatar name={record.user?.name} avatar={record.user?.avatar} />
        </ActionLink>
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
