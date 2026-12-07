import { X } from "lucide-react";

import { Button } from "@/shared/components/ui/Button";
import { useConfirmStore } from "@/shared/store/confirm.store";
import { SubscriptionCancelConfirmation } from "../shared/SubscriptionCancelConfirmation";
import { useCancelSubscription } from "../../hooks/useCancelSubscription";
import type { ISubscription } from "../../types/subscription.types";
import { normalizeSubscriptionStatus } from "../../utils/subscription.utils";

interface Props {
  subscription: ISubscription;
}

export const SubscriptionActions = ({ subscription }: Props) => {
  const openConfirm = useConfirmStore((state) => state.openConfirm);
  const setConfirmLoading = useConfirmStore((state) => state.setLoading);
  const cancelMutation = useCancelSubscription();

  if (normalizeSubscriptionStatus(subscription.status) !== "active") {
    return null;
  }

  const handleCancel = () => {
    openConfirm({
      title: "Cancel Subscription",
      message: <SubscriptionCancelConfirmation subscription={subscription} />,
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await cancelMutation.mutateAsync(subscription.id);
        } catch {
          // MutationCache reports the failure to the user.
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  return (
    <div className="flex justify-end gap-2">
      <Button
        aria-label="Cancel current subscription"
        title="Cancel current subscription"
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
