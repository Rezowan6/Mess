import { Badge } from "@/shared/components/ui/Badge";
import { PricingCardHeader } from "@/shared/components/ui/PricingCardHeader";
import { formatDate } from "@/shared/utils/date.utils";
import type { IPlan } from "../types/plan.types";

interface Props {
  plan: IPlan;
}

export const PlanCard = ({ plan }: Props) => {
  return (
    <div
      className={`relative w-full space-y-2 rounded-theme-xl border bg-theme-card p-8 shadow-theme-sm transition hover:-translate-y-1 hover:shadow-theme-lg ${
        plan.isActive ? "border-theme-info" : "border-theme-border"
      }`}
    >
      <PricingCardHeader plan={plan} />

      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-theme-border pb-3">
          <span className="text-sm text-theme-text-muted">Slug</span>
          <span className="font-medium text-theme-text">{plan.slug}</span>
        </div>

        <div className="flex items-center justify-between border-b border-theme-border pb-3">
          <span className="text-sm text-theme-text-muted">Monthly Price</span>
          <span className="font-semibold text-theme-text">
            {plan.currency} {plan.monthlyPrice}
          </span>
        </div>

        <div className="flex items-center justify-between border-b border-theme-border pb-3">
          <span className="text-sm text-theme-text-muted">Yearly Price</span>
          <span className="font-semibold text-theme-text">
            {plan.currency} {plan.yearlyPrice}
          </span>
        </div>

        <div className="flex items-center justify-between border-b border-theme-border pb-3">
          <span className="text-sm text-theme-text-muted">Duration</span>
          <span className="font-medium text-theme-text">
            {plan.durationDays} Days
          </span>
        </div>

        <div className="flex items-center justify-between border-b border-theme-border pb-3">
          <span className="text-sm text-theme-text-muted">
            Maximum Members
          </span>
          <span className="font-medium text-theme-text">
            {plan.maxMembers === -1 ? "Unlimited" : plan.maxMembers}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm text-theme-text-muted">Status</span>

          <Badge variant={plan.isActive ? "success" : "error"} size="sm">
            {plan.isActive ? "Active" : "Inactive"}
          </Badge>
        </div>
      </div>

      <div className="border-t border-theme-border pt-4">
        <p className="mb-1 text-sm font-medium text-theme-text">Description</p>

        <p className="text-sm text-theme-text-muted">
          {plan.description || "No description available."}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 border-t border-theme-border pt-4 text-sm">
        <div>
          <p className="text-theme-text-muted">Created At</p>
          <p className="font-medium text-theme-text">
            {formatDate(plan.createdAt)}
          </p>
        </div>

        <div>
          <p className="text-theme-text-muted">Updated At</p>
          <p className="font-medium text-theme-text">
            {formatDate(plan.updatedAt)}
          </p>
        </div>
      </div>
    </div>
  );
};
