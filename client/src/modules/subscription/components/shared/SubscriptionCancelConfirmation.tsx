import { RecordDeleteMessage } from "@/shared/data-display/RecordDeleteMessage";
import type { ISubscription } from "../../types/subscription.types";

interface Props {
  subscription: ISubscription;
}

export const SubscriptionCancelConfirmation = ({ subscription }: Props) => (
  <RecordDeleteMessage
    description="Cancel this subscription? This action requires backend approval; historical billing records will remain unchanged."
    details={[
      {
        label: "Plan",
        value: subscription.plan?.name ?? `Plan #${subscription.planId}`,
      },
      { label: "Amount", value: subscription.amount },
      { label: "Status", value: subscription.status, highlight: true },
    ]}
  />
);
