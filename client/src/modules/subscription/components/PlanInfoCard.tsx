import { getPlanInfo } from "../configs/planInfo.config";
import type { ISubscription } from "../types/subscription.types";
import { Timeline, TimelineItem } from "@/shared/components/ui/Timeline";

interface Props {
  subscription: ISubscription;
}

export const PlanInfoCard = ({ subscription }: Props) => {
  return (
    <div className="rounded-xl border border-theme-border p-3  md:p-4 shadow-theme-md">
      <h3 className="mb-4 font-semibold text-theme-brand">Plan Information</h3>

      <Timeline>
        {getPlanInfo(subscription).map((item) => (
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
