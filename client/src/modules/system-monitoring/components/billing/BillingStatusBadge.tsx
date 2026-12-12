import { Badge } from "@/shared/components/ui/Badge";

import {
  resolveJobStatusBadge,
  resolvePaymentStatusBadge,
  resolveSubscriptionStatusBadge,
  BILLING_INCIDENT_SEVERITY_BADGE,
  BILLING_INCIDENT_STATE_BADGE,
} from "../../configs/billing/billingStatus.config";

type BillingBadgeKind =
  | "payment"
  | "subscription"
  | "job"
  | "incident-severity"
  | "incident-state";

interface Props {
  kind: BillingBadgeKind;
  value: string;
  size?: "xs" | "sm" | "md";
}

export const BillingStatusBadge = ({ kind, value, size = "sm" }: Props) => {
  let config: { label: string; variant: Parameters<typeof Badge>[0]["variant"] };

  switch (kind) {
    case "payment":
      config = resolvePaymentStatusBadge(value);
      break;
    case "subscription":
      config = resolveSubscriptionStatusBadge(value);
      break;
    case "job":
      config = resolveJobStatusBadge(value);
      break;
    case "incident-severity":
      config = BILLING_INCIDENT_SEVERITY_BADGE[value.toUpperCase()] ?? {
        label: value,
        variant: "neutral",
      };
      break;
    case "incident-state":
      config = BILLING_INCIDENT_STATE_BADGE[value.toUpperCase()] ?? {
        label: value,
        variant: "neutral",
      };
      break;
    default:
      config = { label: value, variant: "neutral" };
  }

  return (
    <Badge variant={config.variant} size={size} className="w-fit">
      {config.label}
    </Badge>
  );
};
