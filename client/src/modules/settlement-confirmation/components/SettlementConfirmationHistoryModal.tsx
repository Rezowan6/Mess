import { History } from "lucide-react";
import { useMemo } from "react";

import { EmptyState } from "@/shared/components/feedback/EmptyState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { Button } from "@/shared/components/ui/Button";
import { Modal } from "@/shared/components/ui/Modal";
import { ToneNotice } from "@/shared/components/ui/ToneNotice";
import { DetailSection } from "@/shared/data-display/DetailSection";

import {
  SETTLEMENT_CONFIRMATION_DEFAULT_PAGE_SIZE,
  SETTLEMENT_CONFIRMATION_MESSAGES,
} from "../configs/settlementConfirmation.config";
import { useSettlementConfirmationHistory } from "../hooks/useSettlementConfirmationHistory";
import { getHistoryNotice } from "../utils/settlementConfirmation.history";
import { ConfirmationHistoryHeader } from "./history/ConfirmationHistoryHeader";
import { ConfirmationHistorySkeleton } from "./history/ConfirmationHistorySkeleton";
import { ConfirmationTimeline } from "./history/ConfirmationTimeline";

interface Props {
  settlementId: string | null;
  onClose: () => void;
}

// One object outside the component, so the query does not get a new params object on every render
const HISTORY_PARAMS = {
  page: 1,
  limit: SETTLEMENT_CONFIRMATION_DEFAULT_PAGE_SIZE,
  sortOrder: "DESC",
} as const;

export const SettlementConfirmationHistoryModal = ({
  settlementId,
  onClose,
}: Props) => {
  const query = useSettlementConfirmationHistory(
    settlementId ?? undefined,
    HISTORY_PARAMS,
    Boolean(settlementId),
  );

  // The API sends the newest record first
  const newestFirst = query.data?.data;
  const latest = newestFirst?.[0];

  // The timeline reads better from the first step to the latest one
  const timeline = useMemo(
    () => [...(newestFirst ?? [])].reverse(),
    [newestFirst],
  );

  const { empty, error } = SETTLEMENT_CONFIRMATION_MESSAGES.history;

  const renderBody = () => {
    if (query.isPending) {
      return <ConfirmationHistorySkeleton />;
    }

    // If a refresh fails but old data exists, the old history stays on screen
    if (query.isError && !query.data) {
      return (
        <ErrorState
          title={error.title}
          description={error.description}
          onRetry={() => void query.refetch()}
        />
      );
    }

    if (!latest) {
      return <EmptyState title={empty.title} description={empty.description} />;
    }

    return (
      <div className="space-y-6">
        <ConfirmationHistoryHeader
          latest={latest}
          count={query.data?.meta?.total ?? timeline.length}
        />

        <ToneNotice {...getHistoryNotice(latest)} />

        <DetailSection title="Activity" icon={<History />}>
          <ConfirmationTimeline records={timeline} />
        </DetailSection>
      </div>
    );
  };

  return (
    <Modal
      isOpen={Boolean(settlementId)}
      onClose={onClose}
      title={`Settlement #${settlementId ?? ""} confirmation history`}
      size="lg"
    >
      <div className="space-y-6">
        {renderBody()}

        <div className="flex justify-end border-t border-theme-border pt-4">
          <Button type="button" variant="error" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};
