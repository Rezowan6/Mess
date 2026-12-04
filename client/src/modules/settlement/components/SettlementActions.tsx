import {
  Ban,
  Pencil,
  // RotateCcw,
  Scale,
  AlertTriangle,
  ShieldAlert,
} from "lucide-react";

import { Button } from "@/shared/components/ui/Button";

import type { ISettlement } from "../types/settlement.types";

export type SettlementActionMode =
  "cancel" | "resolve" | "escalate" | "new-attempt";

interface Props {
  settlement: ISettlement;
  onEdit: (settlement: ISettlement) => void;
  onStatusAction: (settlement: ISettlement, mode: SettlementActionMode) => void;
  onDispute: (settlement: ISettlement) => void;
}

export const SettlementActions = ({
  settlement,
  onEdit,
  onStatusAction,
  onDispute,
}: Props) => {
  const actions = settlement.allowedActions ?? [];

  const canUpdate = actions.includes("UPDATE");
  const canCancel = actions.includes("CANCEL");
  const canResolve = actions.includes("RESOLVE_DISPUTE");
  const canEscalate = actions.includes("ESCALATE_DISPUTE");
  // const canNewAttempt = actions.includes("NEW_ATTEMPT");
  const canDispute = actions.includes("DISPUTE");

  if (
    !canUpdate &&
    !canCancel &&
    !canResolve &&
    !canEscalate &&
    // !canNewAttempt &&
    !canDispute
  ) {
    return null;
  }

  return (
    <div className="flex items-center justify-end gap-1">
      {canUpdate && (
        <Button
          unstyled
          type="button"
          className="text-theme-danger"
          aria-label="Edit settlement"
          leftIcon={<Pencil size={18} />}
          onClick={() => onEdit(settlement)}
        />
      )}

      {canCancel && (
        <Button
          type="button"
          variant="warning"
          tooltip="Cancel settlement"
          aria-label="Cancel settlement"
          className="text-theme-danger"
          leftIcon={<Ban size={16} />}
          onClick={() => onStatusAction(settlement, "cancel")}
        />
      )}

      {canDispute && (
        <Button
          type="button"
          variant="error"
          tooltip="Dispute settlement"
          aria-label="Dispute settlement"
          className="text-theme-danger"
          leftIcon={<ShieldAlert size={16} />}
          onClick={() => onDispute(settlement)}
        />
      )}

      {canResolve && (
        <Button
          type="button"
          variant="success"
          tooltip="Resolve dispute"
          aria-label="Resolve dispute"
          leftIcon={<Scale size={16} />}
          onClick={() => onStatusAction(settlement, "resolve")}
        />
      )}

      {canEscalate && (
        <Button
          type="button"
          tooltip="Escalate dispute"
          aria-label="Escalate dispute"
          className="text-theme-warning"
          leftIcon={<AlertTriangle size={16} />}
          onClick={() => onStatusAction(settlement, "escalate")}
        />
      )}

      {/* {canNewAttempt && (
        <Button
          type="button"
          variant="ghost"
          tooltip="Create new attempt"
          aria-label="Create new attempt"
          leftIcon={<RotateCcw size={16} />}
          onClick={() => onStatusAction(settlement, "new-attempt")}
        />
      )} */}
    </div>
  );
};
