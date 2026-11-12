// File: partyExpense.columns.ts

import { ActionLink } from "@/shared/components/ui/ActionLink";
import { Badge } from "@/shared/components/ui/Badge";
import { DateCell } from "@/shared/components/ui/DateCell";
import type { TableColumn } from "@/shared/components/ui/Table";
import { ROUTES } from "@/shared/constants/routes";
import { PartyExpenseActions } from "../components/action/PartyExpenseActions";
import type { IPartyExpense } from "../types/partyExpense.types";
import { usePartyExpenseTablePermissions } from "./partyExpense.columns.permission";
import { formatTaka } from "@/shared/utils/format.utils";

export const usePartyExpenseColumns = (
  onEdit: (expense: IPartyExpense) => void,
): TableColumn<IPartyExpense>[] => {
  const { canViewActions } = usePartyExpenseTablePermissions();
  const columns: TableColumn<IPartyExpense>[] = [
    {
      key: "date",
      title: "Date",
      render: (expense) => <DateCell date={expense.date} />,
    },
    {
      key: "amount",
      title: "Total Amount",
      align: "right",
      render: (expense) => formatTaka(expense.amount),
    },
    {
      key: "description",
      title: "Description",
      align: "center",
      render: (expense) => (
        <>
          <Badge size="sm" variant="soft-success">
            {expense.description ?? "-"}
          </Badge>
        </>
      ),
    },
    {
      key: "members",
      title: "Members",
      render: (expense) => (
        <ActionLink state={expense} to={`${ROUTES.EXPENSE}/party/history`}>
          {expense.members?.length ?? 0} Details
        </ActionLink>
      ),
    },
  ];

  if (canViewActions) {
    columns.push({
      key: "actions",
      title: "Actions",
      align: "center",
      render: (expense) => (
        <PartyExpenseActions partyExpense={expense} onEdit={onEdit} />
      ),
    });
  }

  return columns;
};
