import { X } from "lucide-react";

import { Button } from "@/shared/components/ui/Button";
import { useConfirmStore } from "@/shared/store/confirm.store";
import { useCancelSubscription } from "../hooks/useCancelSubscription";
import type { ISubscription } from "../types/subscription.types";
import { normalizeSubscriptionStatus } from "../utils/subscription.utils";

interface Props {
  subscription: ISubscription;
}

export const SubscriptionActions = ({ subscription }: Props) => {
  const openConfirm = useConfirmStore((state) => state.openConfirm);
  const cancelMutation = useCancelSubscription();

  if (normalizeSubscriptionStatus(subscription.status) !== "active") {
    return null;
  }

  const handleCancel = () => {
    openConfirm({
      title: "Cancel Subscription",
      message: (
        <>
          Are you sure you want to cancel this subscription?
          <p className="mt-2 text-sm text-theme-text-muted">
            This action cannot be completed from the client without backend
            approval. Your historical billing records will remain unchanged.
          </p>
        </>
      ),
      onConfirm: async () => {
        await cancelMutation.mutateAsync(subscription.id);
      },
    });
  };

  return (
    <div className="flex justify-end gap-2">
      <Button
        aria-label="Cancel current subscription"
        variant="error"
        leftIcon={<X size={16} />}
        onClick={handleCancel}
        loading={cancelMutation.isPending}
        loadingText="Cancelling..."
      >
        Cancel Subscription
      </Button>
    </div>
  );
};
