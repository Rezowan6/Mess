import { Check, X } from "lucide-react";
import type { IPlanFeature } from "@/modules/plan/types/plan.types";

interface Props {
  features: IPlanFeature[];
  allFeatures?: IPlanFeature[];
  showUnavailable?: boolean;
}

export const PricingCardFeatures = ({
  features,
  allFeatures,
  showUnavailable = false,
}: Props) => {
  const includedFeatureIds = new Set(
    features
      .filter(
        (feature) => feature.isActive && feature.PlanFeature?.value === "true",
      )
      .map((feature) => feature.id),
  );

  const visibleFeatures = showUnavailable
    ? (allFeatures ?? features)
    : features.filter(
        (feature) => feature.isActive && feature.PlanFeature?.value === "true",
      );

  return (
    <ul className="space-y-3">
      {visibleFeatures.map((feature) => {
        const isIncluded = includedFeatureIds.has(feature.id);

        return (
          <li
            key={feature.id}
            className={`flex items-start gap-3 text-sm ${
              isIncluded ? "text-theme-text" : "text-theme-text-muted"
            }`}
          >
            {isIncluded ? (
              <Check
                size={18}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-theme-success"
              />
            ) : (
              <X
                size={18}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-theme-text-muted"
              />
            )}

            <span>{feature.name}</span>
          </li>
        );
      })}
    </ul>
  );
};
