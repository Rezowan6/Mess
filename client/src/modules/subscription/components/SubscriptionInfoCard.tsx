import { getSubscriptionInfo } from "../configs/subscriptionInfo.config";
import type { ISubscription } from "../types/subscription.types";
import { Timeline, TimelineItem } from "@/shared/components/ui/Timeline";

interface Props {
  subscription: ISubscription;
}

export const SubscriptionInfoCard = ({ subscription }: Props) => {
  return (
    <div className="rounded-xl border border-theme-border shadow-theme-md p-3 md:p-4">
      <h3 className="mb-4 font-semibold text-theme-brand">
        Subscription Information
      </h3>

      <Timeline>
        {getSubscriptionInfo(subscription).map((item) => (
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
        ))}
      </Timeline>
    </div>
  );
};
