import { DataTableSection } from "@/shared/components/ui/DataTableSection";
import { filterBySearch } from "@/shared/utils/search.utils";

import { EGG_MESSAGES } from "../configs/egg.message";
import { useEggSummaryColumns } from "../configs/egg.summary.columns";
import { useEggSummaryTable } from "../hooks/useEggSummaryTable";
import { AddEggModal } from "./AddEggModal";
import { EggTableSkeleton } from "./skeleton/EggTableSkeleton";

const SEARCH_PLACEHOLDERS = ["member name", "email"];

export const EggSummaryTable = () => {
  const {
    eggs,
    meta,
    isPending,
    isFetchingInBackground,
    isError,
    refetch,
    search,
    isEditOpen,
    handleCloseEdit,
    selectedEgg,
    handleSearch,
    handlePage,
  } = useEggSummaryTable();

  const columns = useEggSummaryColumns();
  const visibleEggs = filterBySearch(eggs, search, (egg) => [
    egg.member.name,
    egg.member.email,
  ]);

  const totalEgg = visibleEggs.reduce(
    (sum, item) => sum + Number(item.quantity ?? 0),
    0,
  );

  return (
    <>
      <DataTableSection
        columns={columns}
        data={visibleEggs}
        meta={isFetchingInBackground ? undefined : meta}
        isPending={isPending}
        isFetching={isFetchingInBackground}
        isError={isError}
        refetch={refetch}
        skeleton={<EggTableSkeleton />}
        message={EGG_MESSAGES}
        search={search}
        onSearch={handleSearch}
        searchDebounce={false}
        onPageChange={handlePage}
        placeholderTexts={SEARCH_PLACEHOLDERS}
        summary={{
          label: "Total Egg",
          amount: totalEgg,
          suffix: " pcs",
        }}
      />

      <AddEggModal
        isOpen={isEditOpen}
        onClose={handleCloseEdit}
        egg={selectedEgg ?? undefined}
      />
    </>
  );
};
