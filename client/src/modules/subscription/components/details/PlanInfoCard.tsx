import { getPlanInfo } from "../../configs/planInfo.config";
import type { ISubscription } from "../../types/subscription.types";
import { Timeline, TimelineItem } from "@/shared/components/ui/Timeline";

interface Props {
  subscription: ISubscription;
}

export const PlanInfoCard = ({ subscription }: Props) => {
  return (
    <div className="rounded-theme-lg border border-theme-border p-3 shadow-theme-md md:p-4">
      <h3 className="mb-4 font-semibold text-theme-brand">Plan Information</h3>

      <Timeline>
        {getPlanInfo(subscription).map((item) => (
          <TimelineItem key={item.key} tone={item.tone}>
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
