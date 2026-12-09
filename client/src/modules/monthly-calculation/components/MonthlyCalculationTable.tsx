import { useAuthStore } from "@/modules/auth/store/auth.store";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { Table } from "@/shared/components/ui/Table";
import { useTableSearchParams } from "@/shared/hooks/useTableSearchParams";

import { useMonthlyCalculationColumns } from "../configs/monthlyCalculation.columns";
import { MONTHLY_CALCULATION_MESSAGES } from "../configs/monthlyCalculation.messages";
import { useMonthlyCalculation } from "../hooks/useMonthlyCalculation";
import { MonthlyCalculationInfoCard } from "./MonthlyCalculationInfoCard";
import { MonthlyCalculationPdfButton } from "./MonthlyCalculationPdfButton";
import { MonthlyCalculationSkeleton } from "./MonthlyCalculationSkeleton";
import type { IMonthlyCalculationMember } from "../types/monthlyCalculation.types";

const SEARCH_PLACEHOLDERS = ["member name", "email"];

interface Props {
  onPay?: (member: IMonthlyCalculationMember) => void;
  onConfirmReceived?: (member: IMonthlyCalculationMember) => void;
}

export const MonthlyCalculationTable = ({
  onPay,
  onConfirmReceived,
}: Props) => {
  const { search, handleSearch } = useTableSearchParams({
    resetPageOnMount: false,
  });
  const { data, isPending, isFetchingInBackground, isError, refetch } =
    useMonthlyCalculation(search);
  const currentUserId = useAuthStore((state) => state.user?.id);
  const currentUserRole = useAuthStore((state) => state.user?.role);
  const columns = useMonthlyCalculationColumns({
    currentUserId,
    currentUserRole,
    onPay,
    onConfirmReceived,
  });

  const calculation = data?.data;
  const members = calculation?.members ?? [];

  if (isPending && !data) {
    return <MonthlyCalculationSkeleton />;
  }

  return (
    <div className="mb-12 space-y-6">
      {calculation && <MonthlyCalculationInfoCard calculation={calculation} />}

      <SearchInput
        value={search}
        onChange={handleSearch}
        placeholderTexts={SEARCH_PLACEHOLDERS}
        debounce={false}
      />

      <Table
        columns={columns}
        data={members}
        error={isError}
        updating={isFetchingInBackground}
        message={MONTHLY_CALCULATION_MESSAGES}
        refetch={refetch}
      />

      <div className="flex justify-end">
        <MonthlyCalculationPdfButton />
      </div>
    </div>
  );
};
