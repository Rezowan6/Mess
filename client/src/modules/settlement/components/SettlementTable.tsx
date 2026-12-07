import { TableLoadingState } from "@/shared/components/feedback/TableLoadingState";
import { DataTableSection } from "@/shared/components/ui/DataTableSection";
import type { TableColumn } from "@/shared/components/ui/Table";

import { SETTLEMENT_MESSAGES } from "../configs/settlement.messages";
import type { ISettlement } from "../types/settlement.types";

interface Props {
  columns: TableColumn<ISettlement>[];
  data: ISettlement[];
  meta?: {
    page: number;
    totalPages: number;
  };
  isPending: boolean;
  isFetching: boolean;
  isError: boolean;
  refetch: () => void;
  search: string;
  onSearch: (value: string) => void;
  onPageChange: (page: number) => void;
}

export const SettlementTable = ({
  columns,
  data,
  meta,
  isPending,
  isFetching,
  isError,
  refetch,
  search,
  onSearch,
  onPageChange,
}: Props) => (
  <DataTableSection
    columns={columns}
    data={data}
    meta={meta}
    isPending={isPending}
    isFetching={isFetching}
    isError={isError}
    refetch={refetch}
    skeleton={<TableLoadingState rows={8} columns={8} />}
    message={SETTLEMENT_MESSAGES}
    search={search}
    onSearch={onSearch}
    onPageChange={onPageChange}
    placeholderTexts={["member name", "payer name", "payee name"]}
  />
);
