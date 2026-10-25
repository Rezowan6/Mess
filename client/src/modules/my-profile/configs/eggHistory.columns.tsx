import { DateCell } from "@/shared/components/ui/DateCell";
import type { TableColumn } from "@/shared/components/ui/Table";
import { formatPcs } from "@/shared/utils/format.utils";

interface IEggHistory {
  id: number;
  quantity: number | string;
  eggDate: string;
  createdAt: string;
}

export const useEggHistoryColumns = (): TableColumn<IEggHistory>[] => {
  return [
    {
      key: "eggDate",
      title: "Date",
      render: (egg) => <DateCell date={egg.eggDate} />,
    },
    {
      key: "quantity",
      title: "Quantity",
      render: (egg) => formatPcs(egg.quantity),
    },
  ];
};
