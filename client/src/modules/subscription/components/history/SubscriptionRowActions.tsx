import { Eye, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/shared/components/ui/Button";
import { ROUTES } from "@/shared/constants/routes";
import { useConfirmStore } from "@/shared/store/confirm.store";

import { useCancelSubscription } from "../../hooks/useCancelSubscription";
import type { ISubscription } from "../../types/subscription.types";
import { normalizeSubscriptionStatus } from "../../utils/subscription.utils";
import { SubscriptionCancelConfirmation } from "../shared/SubscriptionCancelConfirmation";

interface Props {
  subscription: ISubscription;
}

export const SubscriptionRowActions = ({ subscription }: Props) => {
  const navigate = useNavigate();
  const openConfirm = useConfirmStore((state) => state.openConfirm);
  const setConfirmLoading = useConfirmStore((state) => state.setLoading);

  const cancelMutation = useCancelSubscription();

  return (
    <div className="flex items-center gap-1">
      <Button
        unstyled
        aria-label={`View subscription ${subscription.id}`}
        title="View subscription details"
        leftIcon={<Eye size={16} />}
        onClick={() => navigate(`${ROUTES.SUBSCRIPTION}/${subscription.id}`)}
      />

      {normalizeSubscriptionStatus(subscription.status) === "active" && (
        <Button
          unstyled
          aria-label={`Cancel subscription ${subscription.id}`}
          title="Cancel subscription"
          leftIcon={<X size={16} />}
          onClick={() =>
            openConfirm({
              title: "Cancel Subscription",
              message: (
                <SubscriptionCancelConfirmation
                  subscription={subscription}
                />
              ),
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
            })
          }
        />
      )}
    </div>
  );
};
