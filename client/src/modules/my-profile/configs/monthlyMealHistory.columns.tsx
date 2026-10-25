import { DateCell } from "@/shared/components/ui/DateCell";
import type { TableColumn } from "@/shared/components/ui/Table";

interface IMonthlyMealHistory {
  date: string;
  breakfast: number;
  lunch: number;
  dinner: number;
  guestMeal: number;
}

export const useMonthlyMealHistoryColumns =
  (): TableColumn<IMonthlyMealHistory>[] => {
    const columns: TableColumn<IMonthlyMealHistory>[] = [
      {
        key: "date",
        title: "Date",
        render: (row) => <DateCell date={row.date} />,
      },

      {
        key: "breakfast",
        title: "Breakfast",
        render: (row) => row.breakfast,
      },

      {
        key: "lunch",
        title: "Lunch",
        render: (row) => row.lunch,
      },

      {
        key: "dinner",
        title: "Dinner",
        render: (row) => row.dinner,
      },

      {
        key: "total",
        title: "Total",
        render: (row) =>
          Number(row.breakfast) + Number(row.lunch) + Number(row.dinner),
      },
    ];

    return columns;
  };
