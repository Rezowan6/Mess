import { Ban, Pencil, Scale } from "lucide-react";

import { Button } from "@/shared/components/ui/Button";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";

import type { ISettlement } from "../types/settlement.types";

export type SettlementActionMode = "cancel" | "resolve";

interface Props {
  settlement: ISettlement;
  onEdit: (settlement: ISettlement) => void;
  onStatusAction: (settlement: ISettlement, mode: SettlementActionMode) => void;
}

export const SettlementActions = ({
  settlement,
  onEdit,
  onStatusAction,
}: Props) => {
  const { can } = useRBAC();

  const canManage = can(PERMISSIONS.SETTLEMENT_UPDATE);
  const isPending = settlement.status === "PENDING";
  const isDisputed = settlement.status === "DISPUTED";
  const hasActions = canManage && (isPending || isDisputed);

  // Do not leave an empty Actions cell when the user cannot manage settlements
  // or the settlement has no available action.
  if (!hasActions) return null;

  return (
    <div className="flex items-center justify-end gap-1">
      {isPending && (
        <>
          <Button
            type="button"
            variant="ghost"
            tooltip="Edit settlement"
            aria-label="Edit settlement"
            leftIcon={<Pencil size={16} />}
            onClick={() => onEdit(settlement)}
          />

          <Button
            type="button"
            variant="ghost"
            tooltip="Cancel settlement"
            aria-label="Cancel settlement"
            className="text-theme-danger"
            leftIcon={<Ban size={16} />}
            onClick={() => onStatusAction(settlement, "cancel")}
          />
        </>
      )}

      {isDisputed && (
        <Button
          type="button"
          variant="ghost"
          tooltip="Resolve dispute"
          aria-label="Resolve dispute"
          leftIcon={<Scale size={16} />}
          onClick={() => onStatusAction(settlement, "resolve")}
        />
      )}
    </div>
  );
};
