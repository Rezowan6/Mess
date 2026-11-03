import { useState } from "react";

import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { Button } from "@/shared/components/ui/Button";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { PermissionGuard } from "@/shared/guards/permission.guard";

import { SettlementConfirmationActionModal } from "../components/SettlementConfirmationActionModal";
import { SettlementConfirmationHistoryModal } from "../components/SettlementConfirmationHistoryModal";
import { SettlementConfirmationTable } from "../components/SettlementConfirmationTable";

export const SettlementConfirmationPage = () => {
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [selectedSettlementId, setSelectedSettlementId] = useState<
    string | null
  >(null);

  return (
    <PermissionGuard permission={PERMISSIONS.SETTLEMENT_VIEW}>
      <ManagementPage
        title="Settlement Confirmation"
        description="Review your settlement confirmations and submit an action when required."
        action={
          <Button
            type="button"
            variant="primary"
            onClick={() => setIsActionModalOpen(true)}
          >
            Submit Confirmation
          </Button>
        }
      >
        <section className="rounded-theme-xl border border-theme-border bg-theme-card p-4 shadow-theme-sm sm:p-6">
          <div className="mb-5 flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-theme-text sm:text-xl">
              My confirmation history
            </h2>
            <p className="text-sm text-theme-text-muted">
              Track the settlement actions you have submitted in the active
              tenant and meal session.
            </p>
          </div>

          <SettlementConfirmationTable
            onViewHistory={(settlementId) =>
              setSelectedSettlementId(settlementId)
            }
          />
        </section>
      </ManagementPage>

      <SettlementConfirmationActionModal
        isOpen={isActionModalOpen}
        onClose={() => setIsActionModalOpen(false)}
        onSuccess={(settlementId) => setSelectedSettlementId(settlementId)}
      />

      <SettlementConfirmationHistoryModal
        settlementId={selectedSettlementId}
        onClose={() => setSelectedSettlementId(null)}
      />
    </PermissionGuard>
  );
};
