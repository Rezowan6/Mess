import { DateCell } from "@/shared/components/ui/DateCell";
import type { TableColumn } from "@/shared/components/ui/Table";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";
import { formatPcs } from "@/shared/utils/format.utils";
import { EggHistoryAction } from "../components/EggHistoryAction";
import type { IEgg } from "../types/egg.types";

export const eggHistoryColumns = (
  onEdit: (egg: IEgg) => void,
): TableColumn<IEgg>[] => {
  const { can } = useRBAC();

  const column: TableColumn<IEgg>[] = [
    {
      key: "eggDate",
      title: "Date",
      render: (egg) => <DateCell date={egg.eggDate} />,
    },
    {
      key: "quantity",
      title: "Egg Quantity",
      render: (egg) => formatPcs(egg.quantity),
    },
  ];

  if (can(PERMISSIONS.EXPENSE_CREATE)) {
    column.push({
      key: "action",
      title: "Action",
      render: (egg) => <EggHistoryAction egg={egg} onEdit={onEdit} />,
    });
  }

  return column;
};
