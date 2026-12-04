import { ArrowLeftRight, History, Scale, Wallet } from "lucide-react";

import { Button } from "@/shared/components/ui/Button/Button";
import { Modal } from "@/shared/components/ui/Modal";
import { DetailSection } from "@/shared/data-display/DetailSection";

import type { ISettlement } from "../types/settlement.types";
import { SettlementBalanceChange } from "./details/SettlementBalanceChange";
import { SettlementDetailsHeader } from "./details/SettlementDetailsHeader";
import { SettlementPartiesFlow } from "./details/SettlementPartiesFlow";
import { SettlementPaymentInfo } from "./details/SettlementPaymentInfo";
import { SettlementSnapshot } from "./details/SettlementSnapshot";
import { SettlementStatusNotice } from "./details/SettlementStatusNotice";
import { SettlementTimeline } from "./details/SettlementTimeline";

interface Props {
  settlement: ISettlement | null;
  onNavigateAttempt?: (settlementId: string) => void;
  onClose: () => void;
}

export const SettlementDetailsModal = ({
  settlement,
  onNavigateAttempt,
  onClose,
}: Props) => {
  if (!settlement) return null;

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`Settlement #${settlement.id}`}
      size="lg"
    >
      <div className="space-y-6">
        <SettlementDetailsHeader settlement={settlement} />

        <SettlementStatusNotice settlement={settlement} />

        <DetailSection title="Who pays whom" icon={<ArrowLeftRight />}>
          <SettlementPartiesFlow settlement={settlement} />
        </DetailSection>

        <DetailSection title="Payment" icon={<Wallet />}>
          <SettlementPaymentInfo settlement={settlement} />
        </DetailSection>

        <DetailSection title="Balance" icon={<Scale />}>
          <SettlementBalanceChange settlement={settlement} />
        </DetailSection>

        <DetailSection title="Activity" icon={<History />}>
          <SettlementTimeline
            settlement={settlement}
            onNavigateAttempt={onNavigateAttempt}
          />
        </DetailSection>

        <SettlementSnapshot settlement={settlement} />

        <div className="flex justify-end border-t border-theme-border pt-4">
          <Button variant="error" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};
