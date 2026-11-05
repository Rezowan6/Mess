import { Button } from "@/shared/components/ui/Button";
import { Modal } from "@/shared/components/ui/Modal";
import { Table } from "@/shared/components/ui/Table";

import {
  SETTLEMENT_CONFIRMATION_DEFAULT_PAGE_SIZE,
  SETTLEMENT_CONFIRMATION_MESSAGES,
} from "../configs/settlementConfirmation.config";
import { settlementConfirmationHistoryColumns } from "../configs/settlementConfirmation.history.columns";
import { useSettlementConfirmationHistory } from "../hooks/useSettlementConfirmationHistory";

interface Props {
  settlementId: string | null;
  onClose: () => void;
}

export const SettlementConfirmationHistoryModal = ({
  settlementId,
  onClose,
}: Props) => {
  const query = useSettlementConfirmationHistory(
    settlementId ?? undefined,
    {
      page: 1,
      limit: SETTLEMENT_CONFIRMATION_DEFAULT_PAGE_SIZE,
      sortOrder: "DESC",
    },
    Boolean(settlementId),
  );

  return (
    <Modal
      isOpen={Boolean(settlementId)}
      onClose={onClose}
      title={`Settlement #${settlementId ?? ""} confirmation history`}
      size="lg"
    >
      <div className="space-y-4">
        <Table
          columns={settlementConfirmationHistoryColumns}
          data={query.data?.data ?? []}
          loading={query.isPending}
          error={query.isError}
          refetch={() => void query.refetch()}
          message={SETTLEMENT_CONFIRMATION_MESSAGES.history}
          stickyHeader
        />
        <div className="flex justify-end">
          <Button type="button" variant="error" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};
