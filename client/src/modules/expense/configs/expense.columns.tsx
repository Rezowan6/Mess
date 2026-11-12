import type { TableColumn } from "@/shared/components/ui/Table";

import type { IExpense } from "../types/expense.types";

import { ExpenseActions } from "../components/ExpenseActions";

import { Badge } from "@/shared/components/ui/Badge";
import { DateTimeCell } from "@/shared/components/ui/DateCell";
import { formatTaka } from "@/shared/utils/format.utils";
import { useExpenseTablePermissions } from "./expense.columns.permission";

export const useExpenseColumns = (
  onEdit: (expense: IExpense) => void,
): TableColumn<IExpense>[] => {
  const { canViewDetails } = useExpenseTablePermissions();

  const columns: TableColumn<IExpense>[] = [
    {
      key: "signature",
      title: "Signature",
      render: (expense) => (
        <>
          <Badge size="sm" variant="soft-success">
            {expense.signature}
          </Badge>
        </>
      ),
    },
    {
      key: "amount",
      title: "Amount",
      align: "right",
      render: (expense) => formatTaka(expense.amount),
    },
    {
      key: "category",
      title: "Category",
      align: "center",
      render: (expense) => (
        <>
          <Badge size="sm" variant="soft-info">
            {expense.category || "-"}
          </Badge>
        </>
      ),
    },
    {
      key: "expenseDate",
      title: "Date",
      align: "center",
      render: (expense) => <DateTimeCell date={expense.expenseDate} />,
    },
  ];

  if (canViewDetails) {
    columns.push({
      key: "actions",
      title: "Actions",
      align: "center",
      render: (expense) => <ExpenseActions expense={expense} onEdit={onEdit} />,
    });
  }

  return columns;
};
