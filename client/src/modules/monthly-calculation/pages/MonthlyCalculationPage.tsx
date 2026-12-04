import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { MonthlyCalculationTable } from "../components/MonthlyCalculationTable";
import { SettlementFormModal } from "@/modules/settlement/components/AddSettlementModal";
import { SettlementConfirmationActionModal } from "@/modules/settlement-confirmation/components/SettlementConfirmationActionModal";
import type { IMonthlyCalculationMember } from "../types/monthlyCalculation.types";

import { SoldProductFormModal } from "@/modules/sold-product/components/SoldProductFormModal";
import { useSoldProduct } from "@/modules/sold-product/hooks/useSoldProduct";
import { PageActionMenu } from "@/shared/components/navigation/PageActionMenu";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { ROUTES } from "@/shared/constants/routes";
import { PermissionGuard } from "@/shared/guards/permission.guard";
import { useRBAC } from "@/shared/hooks/useRBAC";
import { Calendar, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMealSessionStatus } from "@/shared/hooks/useMealSessionStatus";
import { useMySettlements } from "@/modules/settlement/hooks/useMySettlements";

export const MonthlyCalculationPage = () => {
  const [isSoldProductModalOpen, setIsSoldProductModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] =
    useState<IMonthlyCalculationMember | null>(null);
  const [selectedConfirmationId, setSelectedConfirmationId] = useState<
    string | null
  >(null);
  const navigate = useNavigate();

  const { isClosed, isOpen, isLoading, isStatusKnown } = useMealSessionStatus();

  const { can } = useRBAC();
  const mySettlements = useMySettlements();
  const selectedConfirmationSettlement = mySettlements.data?.data.find(
    (settlement) => String(settlement.id) === String(selectedConfirmationId),
  );

  const { data: soldProductData, isPending: isSoldProductPending } =
    useSoldProduct();

  const soldProduct = soldProductData?.data;

  useEffect(() => {
    // Wait until meal session status is available.
    if (isLoading || !isStatusKnown || isSoldProductPending) {
      return;
    }

    // Closed session: never show the sold product modal.
    if (isClosed) {
      setIsSoldProductModalOpen(false);
      return;
    }

    // Open session: show modal only when sold product doesn't exist.
    if (isOpen && !soldProduct) {
      setIsSoldProductModalOpen(true);
    }
  }, [
    isLoading,
    isStatusKnown,
    isClosed,
    isOpen,
    isSoldProductPending,
    soldProduct,
  ]);

  const menuItems = [
    {
      label: "Pending Meals ",
      icon: Calendar,
      onClick: () => {
        navigate(`${ROUTES.MEAL_REQUEST}/pending-meals`);
      },
    },

    {
      label: "Meal Settings",
      icon: Settings,
      onClick: () => {
        navigate(`${ROUTES.SETTINGS}/meal-setting`);
      },
    },
  ];

  return (
    <PermissionGuard permission={PERMISSIONS.MONTHLY_CALCULATION_VIEW}>
      <ManagementPage
        title="Monthly Calculation"
        description="View monthly meal rates, expenses, deposits, and member balances."
        action={
          can(PERMISSIONS.MEAL_ENTRY_CREATE) && (
            <PageActionMenu items={menuItems} placement="bottom-end" />
          )
        }
      >
        <MonthlyCalculationTable
          onPay={
            isClosed && can(PERMISSIONS.SETTLEMENT_CREATE)
              ? (member) => setSelectedMember(member)
              : undefined
          }
          onConfirmReceived={
            isClosed && can(PERMISSIONS.SETTLEMENT_CREATE)
              ? (member) => setSelectedConfirmationId(member.settlementId)
              : undefined
          }
        />

        <SoldProductFormModal
          isOpen={isSoldProductModalOpen}
          onClose={() => setIsSoldProductModalOpen(false)}
        />
      </ManagementPage>

      <SettlementFormModal
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        calculationMember={selectedMember}
      />

      <SettlementConfirmationActionModal
        key={selectedConfirmationId ?? "monthly-confirmation"}
        isOpen={Boolean(selectedConfirmationId)}
        initialAction="confirm-received"
        initialSettlementId={selectedConfirmationId}
        settlementAllowedActions={
          selectedConfirmationSettlement?.allowedActions
        }
        onClose={() => setSelectedConfirmationId(null)}
        onSuccess={() => setSelectedConfirmationId(null)}
      />
    </PermissionGuard>
  );
};
