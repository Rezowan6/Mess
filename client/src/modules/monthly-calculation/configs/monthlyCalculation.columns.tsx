import { Badge } from "@/shared/components/ui/Badge";
import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
import type { TableColumn } from "@/shared/components/ui/Table";
import { formatTaka } from "@/shared/utils/format.utils";

import type { IMonthlyCalculationMember } from "../types/monthlyCalculation.types";
import { MonthlyCalculationSettlementActions } from "../components/settlement/MonthlyCalculationSettlementActions";

const getStatusVariant = (
  status: IMonthlyCalculationMember["status"],
): "soft-error" | "soft-success" | "soft-info" | "soft-warning" => {
  switch (status) {
    case "Payable":
      return "soft-error";
    case "Received":
      return "soft-success";
    case "Paid":
      return "soft-warning";
    default:
      return "soft-info";
  }
};

export const useMonthlyCalculationColumns = ({
  currentUserId,
  currentUserRole,
  onPay,
  onConfirmReceived,
}: {
  currentUserId?: number;
  currentUserRole?: string;
  onPay?: (member: IMonthlyCalculationMember) => void;
  onConfirmReceived?: (member: IMonthlyCalculationMember) => void;
} = {}): TableColumn<IMonthlyCalculationMember>[] => {
  return [
    {
      key: "name",
      title: "Member",
      align: "left",
      render: (member) => (
        <MemberAvatar name={member.name} avatar={member.avatar} />
      ),
    },
    {
      key: "deposit",
      title: "Deposit",
      align: "right",
      render: (member) => (
        <span className="text-theme-success font-bold">
          {formatTaka(member.deposit ?? 0)}
        </span>
      ),
    },
    {
      key: "totalMeal",
      title: "Meal",
      align: "right",
      render: (member) => (
        <span className="text-theme-text">{member.totalMeal ?? 0}</span>
      ),
    },
    {
      key: "totalMealCost",
      title: "Meal Cost",
      align: "right",
      render: (member) => (
        <span className="font-medium text-theme-warning">
          {formatTaka(member.normalMealCost ?? 0)}
        </span>
      ),
    },
    {
      key: "partyCost",
      title: "Party Cost",
      align: "right",
      render: (member) => (
        <span className="font-medium text-theme-warning">
          {formatTaka(member.partyCost ?? 0)}
        </span>
      ),
    },
    {
      key: "eggCost",
      title: "Egg Cost",
      align: "right",
      render: (member) => (
        <span className="font-medium text-theme-warning">
          {formatTaka(member.eggCost ?? 0)}
        </span>
      ),
    },
    {
      key: "memberTotalCost",
      title: "Total Cost",
      align: "right",
      render: (member) => (
        <span className="font-semibold text-theme-text">
          {formatTaka(member.memberCost ?? 0)}
        </span>
      ),
    },
    {
      key: "balance",
      title: "Balance",
      align: "right",
      render: (member) => {
        const balance = Number(member.balance ?? 0);

        const status = member.settlementStatus === "COMPLETED";

        return (
          <span
            className={`font-semibold ${status ? "line-through decoration-theme-warning/90 decoration-1" : ""} ${
              balance < 0
                ? "text-theme-danger"
                : balance > 0
                  ? "text-theme-success"
                  : "text-theme-text-muted"
            }`}
          >
            {formatTaka(Math.abs(balance))}
          </span>
        );
      },
    },
    {
      key: "status",
      title: "Status",
      align: "center",
      render: (member) => (
        <Badge size="sm" variant={getStatusVariant(member.status)}>
          {member.status}
        </Badge>
      ),
    },
    ...(onPay || onConfirmReceived
      ? [
          {
            key: "actions",
            title: "Action",
            align: "center",
            render: (member: IMonthlyCalculationMember) => (
              <MonthlyCalculationSettlementActions
                member={member}
                currentUserId={currentUserId}
                currentUserRole={currentUserRole}
                onPay={onPay}
                onConfirmReceived={onConfirmReceived}
              />
            ),
          } satisfies TableColumn<IMonthlyCalculationMember>,
        ]
      : []),
  ];
};
