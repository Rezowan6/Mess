import { Table } from "@/shared/components/ui/Table";
import { useAuthStore } from "@/modules/auth/store/auth.store";

import { useMonthlyCalculationColumns } from "../configs/monthlyCalculation.columns";
import { MONTHLY_CALCULATION_MESSAGES } from "../configs/monthlyCalculation.messages";
import { useMonthlyCalculation } from "../hooks/useMonthlyCalculation";
import { MonthlyCalculationInfoCard } from "./MonthlyCalculationInfoCard";
import { MonthlyCalculationPdfButton } from "./MonthlyCalculationPdfButton";
import { MonthlyCalculationSkeleton } from "./MonthlyCalculationSkeleton";
import type { IMonthlyCalculationMember } from "../types/monthlyCalculation.types";

interface Props {
  onPay?: (member: IMonthlyCalculationMember) => void;
  onConfirmReceived?: (member: IMonthlyCalculationMember) => void;
}

export const MonthlyCalculationTable = ({
  onPay,
  onConfirmReceived,
}: Props) => {
  const { data, isPending, isError, refetch } = useMonthlyCalculation();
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

  if (isPending) {
    return <MonthlyCalculationSkeleton />;
  }

  return (
    <div className="mb-12 space-y-6">
      {calculation && <MonthlyCalculationInfoCard calculation={calculation} />}

      <Table
        columns={columns}
        data={members}
        error={isError}
        message={MONTHLY_CALCULATION_MESSAGES}
        refetch={refetch}
      />

      <div className="flex justify-end">
        <MonthlyCalculationPdfButton />
      </div>
    </div>
  );
};
