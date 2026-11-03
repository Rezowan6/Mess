import { Ban, Eye, Pencil, Scale } from "lucide-react";

import { Button } from "@/shared/components/ui/Button";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { useRBAC } from "@/shared/hooks/useRBAC";

import type { ISettlement } from "../types/settlement.types";

export type SettlementActionMode = "cancel" | "resolve";

interface Props {
  settlement: ISettlement;
  onEdit: (settlement: ISettlement) => void;
  onView: (settlement: ISettlement) => void;
  onStatusAction: (settlement: ISettlement, mode: SettlementActionMode) => void;
}

export const SettlementActions = ({
  settlement,
  onEdit,
  onView,
  onStatusAction,
}: Props) => {
  const { can } = useRBAC();

  const canManage = can(PERMISSIONS.SETTLEMENT_UPDATE);

  const isPending = settlement.status === "PENDING";
  const isDisputed = settlement.status === "DISPUTED";

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        tooltip="View settlement"
        leftIcon={<Eye size={16} />}
        onClick={() => onView(settlement)}
      />

      {canManage && isPending && (
        <>
          <Button
            type="button"
            variant="ghost"
            tooltip="Edit settlement"
            leftIcon={<Pencil size={16} />}
            onClick={() => onEdit(settlement)}
          />

          <Button
            type="button"
            variant="ghost"
            tooltip="Cancel settlement"
            className="text-theme-danger"
            leftIcon={<Ban size={16} />}
            onClick={() => onStatusAction(settlement, "cancel")}
          />
        </>
      )}

      {canManage && isDisputed && (
        <Button
          type="button"
          variant="ghost"
          tooltip="Resolve dispute"
          leftIcon={<Scale size={16} />}
          onClick={() => onStatusAction(settlement, "resolve")}
        />
      )}
    </div>
  );
};
