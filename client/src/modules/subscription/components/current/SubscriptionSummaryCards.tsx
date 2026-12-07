import { getSubscriptionSummaryCards } from "../../configs/subscriptionSummary.config";
import type { ISubscription } from "../../types/subscription.types";
import { Timeline, TimelineItem } from "@/shared/components/ui/Timeline";

interface Props {
  subscription: ISubscription;
}

export const SubscriptionSummaryCards = ({ subscription }: Props) => {
  const cards = getSubscriptionSummaryCards(subscription);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {cards.map((item) => (
        <Timeline key={item.key}>
          <TimelineItem tone={item.tone}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium text-theme-text-muted">
                {item.title}
              </p>

              <div className="text-sm font-semibold text-theme-text">
                {item.value}
              </div>
            </div>
          </TimelineItem>
        </Timeline>
      ))}
    </div>
  );
};
