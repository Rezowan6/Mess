import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button";
import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
import type { TableColumn } from "@/shared/components/ui/Table";
import { formatTaka } from "@/shared/utils/format.utils";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";

import type { IMonthlyCalculationMember } from "../types/monthlyCalculation.types";

const getStatusVariant = (
  status: IMonthlyCalculationMember["status"],
): "soft-error" | "soft-success" | "soft-info" | "soft-warning" => {
  switch (status) {
    case "Payable":
      return "soft-error";
    case "Received":
      return "soft-success";
    case "Settled":
      return "soft-warning";
    default:
      return "soft-info";
  }
};

export const useMonthlyCalculationColumns = ({
  currentUserId,
  onPay,
  onConfirmReceived,
}: {
  currentUserId?: number;
  onPay?: (member: IMonthlyCalculationMember) => void;
  onConfirmReceived?: (member: IMonthlyCalculationMember) => void;
} = {}): TableColumn<IMonthlyCalculationMember>[] => {
  return [
    {
      key: "name",
      title: "Member",
      render: (member) => (
        <MemberAvatar name={member.name} avatar={member.avatar} />
      ),
    },
    {
      key: "deposit",
      title: "Deposit",
      render: (member) => (
        <span className="text-theme-success font-bold">
          {formatTaka(member.deposit ?? 0)}
        </span>
      ),
    },
    {
      key: "totalMeal",
      title: "Meal",
      render: (member) => (
        <span className="text-theme-text">{member.totalMeal ?? 0}</span>
      ),
    },
    {
      key: "totalMealCost",
      title: "Meal Cost",
      render: (member) => (
        <span className="font-medium text-theme-warning">
          {formatTaka(member.normalMealCost ?? 0)}
        </span>
      ),
    },
    {
      key: "partyCost",
      title: "Party Cost",
      render: (member) => (
        <span className="font-medium text-theme-warning">
          {formatTaka(member.partyCost ?? 0)}
        </span>
      ),
    },
    {
      key: "eggCost",
      title: "Egg Cost",
      render: (member) => (
        <span className="font-medium text-theme-warning">
          {formatTaka(member.eggCost ?? 0)}
        </span>
      ),
    },
    {
      key: "memberTotalCost",
      title: "Total Cost",
      render: (member) => (
        <span className="font-semibold text-theme-text">
          {formatTaka(member.memberCost ?? 0)}
        </span>
      ),
    },
    {
      key: "balance",
      title: "Balance",
      render: (member) => {
        const balance = Number(member.balance ?? 0);

        return (
          <span
            className={`font-semibold ${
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
            render: (member: IMonthlyCalculationMember) => {
              const canPay =
                Boolean(onPay) &&
                member.status === "Received" &&
                member.settlementId === null;
              const canConfirmReceived =
                Boolean(onConfirmReceived) &&
                member.settlementId !== null &&
                member.settlementStatus === "AWAITING_CONFIRMATION" &&
                member.payeeId === currentUserId;

              if (!canPay && !canConfirmReceived) {
                return <span className="text-theme-text-muted">—</span>;
              }

              return (
                <div className="flex items-center gap-1">
                  {canPay && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="text-theme-success"
                      tooltip="Pay this member"
                      aria-label={`Pay ${member.name}`}
                      leftIcon={<ArrowUpRight size={15} />}
                      onClick={() => onPay?.(member)}
                    />
                  )}
                  {canConfirmReceived && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="text-theme-success"
                      tooltip="Confirm payment received"
                      aria-label={`Confirm payment received from ${member.name}`}
                      leftIcon={<CheckCircle2 size={15} />}
                      onClick={() => onConfirmReceived?.(member)}
                    />
                  )}
                </div>
              );
            },
          } satisfies TableColumn<IMonthlyCalculationMember>,
        ]
      : []),
  ];
};
