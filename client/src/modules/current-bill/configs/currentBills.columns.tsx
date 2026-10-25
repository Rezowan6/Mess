import { ActionLink } from "@/shared/components/ui/ActionLink";
import { Badge } from "@/shared/components/ui/Badge";
import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
import type { TableColumn } from "@/shared/components/ui/Table";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { ROUTES } from "@/shared/constants/routes";
import { formatTaka } from "@/shared/utils/format.utils";

import type { ICurrentBill } from "../types/currentBill.types";
import { formatStatusLabel, getStatusBadgeVariant } from "@/shared/utils/status.utils";

export const useCurrentBillsColumns = (): TableColumn<ICurrentBill>[] => {
  const columns: TableColumn<ICurrentBill>[] = [
    {
      key: "member",
      title: "Member",
      sticky: true,
      render: (currentBill) => (
        <ActionLink
          to={`${ROUTES.CURRENT_BILL}/history/${currentBill.userId}`}
          state={currentBill}
          permission={PERMISSIONS.CURRENT_BILL_CREATE}
          onDenied="plain"
          showIcon={false}
          showHoverBorder={false}
        >
          <MemberAvatar
            name={currentBill.member?.name}
            avatar={currentBill.member?.avatar}
          />
        </ActionLink>
      ),
    },
    {
      key: "amount",
      title: "Amount",
      align: "right",
      render: (currentBill) => formatTaka(currentBill.amount),
    },
    {
      key: "status",
      title: "Status",
      align: "center",
      render: (currentBill) => (
        <Badge size="sm" variant={getStatusBadgeVariant(currentBill.status)}>
          {formatStatusLabel(currentBill.status)}
        </Badge>
      ),
    },
  ];

  return columns;
};
