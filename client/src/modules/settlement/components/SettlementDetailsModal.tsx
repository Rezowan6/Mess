import { ArrowLeftRight, History, Scale, Wallet, Gavel } from "lucide-react";
import { useMemo } from "react";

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
import { useSettlement } from "../hooks/useSettlement";
import { useMySettlements } from "../hooks/useMySettlements";
import { useSettlementConfirmationHistory } from "@/modules/settlement-confirmation/hooks/useSettlementConfirmationHistory";
import { ConfirmationTimeline } from "@/modules/settlement-confirmation/components/history/ConfirmationTimeline";
import { Skeleton } from "@/shared/components/feedback/Skeleton";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { EmptyState } from "@/shared/components/feedback/EmptyState";

interface Props {
  settlement: ISettlement | null;
  onNavigateAttempt?: (settlementId: string) => void;
  memberSide?: boolean;
  onClose: () => void;
}

export const SettlementDetailsModal = ({
  settlement,
  onNavigateAttempt,
  memberSide = false,
  onClose,
}: Props) => {
  const settlementId = settlement?.id ?? "0";
  const managerQuery = useSettlement(settlementId, Boolean(settlement) && !memberSide);
  const mySettlementsQuery = useMySettlements({},);
  const confirmationHistory = useSettlementConfirmationHistory(
    settlement ? settlementId : undefined,
    { page: 1, limit: 20, sortOrder: "DESC" },
  );

  const memberRecord = useMemo(
    () =>
      mySettlementsQuery.data?.data.find(
        (record) => String(record.id) === settlementId,
      ) ?? null,
    [mySettlementsQuery.data, settlementId],
  );

  const freshSettlement =
    (memberSide ? memberRecord : managerQuery.data?.data) ?? settlement;
  const confirmationRecords = useMemo(
    () =>
      [...(confirmationHistory.data?.data ?? [])].reverse(),
    [confirmationHistory.data],
  );

  const isPending = memberSide
    ? mySettlementsQuery.isPending
    : managerQuery.isPending;
  const isError = memberSide
    ? mySettlementsQuery.isError
    : managerQuery.isError;

  if (!settlement) return null;

  const details = freshSettlement ?? settlement;

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`Settlement #${settlement.id}`}
      size="lg"
    >
      <div className="space-y-6">
        {isPending ? (
          <div className="space-y-4" aria-label="Loading settlement details">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : isError ? (
          <ErrorState
            title="Unable to load settlement"
            description="Please try again to load fresh settlement details."
            onRetry={() =>
              memberSide
                ? void mySettlementsQuery.refetch()
                : void managerQuery.refetch()
            }
          />
        ) : (
          <>
            <SettlementDetailsHeader settlement={details} />

            <SettlementStatusNotice settlement={details} />

            <DetailSection title="Who pays whom" icon={<ArrowLeftRight />}>
              <SettlementPartiesFlow settlement={details} />
            </DetailSection>

            <DetailSection title="Payment" icon={<Wallet />}>
              <SettlementPaymentInfo settlement={details} />
            </DetailSection>

            <DetailSection title="Balance" icon={<Scale />}>
              <SettlementBalanceChange settlement={details} />
            </DetailSection>

            {(details.resolutionType || details.resolutionNote || details.resolutionReference) && (
              <DetailSection title="Resolution" icon={<Gavel />}>
                <dl className="space-y-2 text-sm">
                  {details.resolutionType && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-theme-text-muted">Outcome</dt>
                      <dd className="text-right font-medium text-theme-text">
                        {details.resolutionType}
                      </dd>
                    </div>
                  )}
                  {details.resolutionReference && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-theme-text-muted">Reference</dt>
                      <dd className="wrap-break-word text-right font-medium text-theme-text">
                        {details.resolutionReference}
                      </dd>
                    </div>
                  )}
                  {details.resolutionNote && (
                    <div>
                      <dt className="text-theme-text-muted">Note</dt>
                      <dd className="mt-1 wrap-break-word text-theme-text">
                        {details.resolutionNote}
                      </dd>
                    </div>
                  )}
                </dl>
              </DetailSection>
            )}

            <DetailSection title="Activity" icon={<History />}>
              <SettlementTimeline
                settlement={details}
                onNavigateAttempt={onNavigateAttempt}
              />
            </DetailSection>

            <DetailSection title="Confirmation timeline" icon={<History />}>
              {confirmationHistory.isPending ? (
                <div className="space-y-3">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : confirmationHistory.isError && !confirmationHistory.data ? (
                <ErrorState
                  title="Unable to load confirmation history"
                  description="Please try again."
                  onRetry={() => void confirmationHistory.refetch()}
                />
              ) : confirmationRecords.length ? (
                <ConfirmationTimeline records={confirmationRecords} />
              ) : (
                <EmptyState
                  title="No confirmation activity"
                  description="No confirmation records were found for this settlement."
                />
              )}
            </DetailSection>

            <SettlementSnapshot settlement={details} />
          </>
        )}

        <div className="flex justify-end border-t border-theme-border pt-4">
          <Button variant="error" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};
