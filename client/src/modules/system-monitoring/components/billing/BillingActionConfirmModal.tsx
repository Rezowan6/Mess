import { Modal } from "@/shared/components/ui/Modal";

import { BillingReasonForm } from "./BillingReasonForm";

interface Props {
  isOpen: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  isLoading?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export const BillingActionConfirmModal = ({
  isOpen,
  title,
  description,
  confirmLabel = "Confirm action",
  isLoading = false,
  onClose,
  onConfirm,
}: Props) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="md">
      <div className="space-y-3">
        {description ? (
          <p className="text-sm text-theme-text-secondary">{description}</p>
        ) : null}
        <p className="text-xs text-theme-text-muted">
          This queues a server-side recovery job. Status will update only after
          the job completes — the UI will not mark the entity as fixed early.
        </p>
        <BillingReasonForm
          confirmLabel={confirmLabel}
          isLoading={isLoading}
          onCancel={onClose}
          onSubmit={onConfirm}
        />
      </div>
    </Modal>
  );
};
