import type { ReactNode } from "react";
import { CheckCircle2, Clock3, Ban, AlertCircle } from "lucide-react";

import { Badge } from "@/shared/components/ui/Badge";
import { cn } from "@/shared/utils/cn";

type BannerTone = "success" | "warning" | "info";

type SettlementBannerStatus =
  "PENDING" | "AWAITING_CONFIRMATION" | "COMPLETED" | "CANCELLED" | "DISPUTED";

const TONE_CLASSES: Record<BannerTone, { box: string; icon: string }> = {
  success: {
    box: "border-theme-success/20 bg-theme-success-soft",
    icon: "bg-theme-success/10 text-theme-success",
  },
  warning: {
    box: "border-theme-warning/20 bg-theme-warning-soft",
    icon: "bg-theme-warning/10 text-theme-warning",
  },
  info: {
    box: "border-theme-info/20 bg-theme-info-soft",
    icon: "bg-theme-info/10 text-theme-info",
  },
};

interface Props {
  tone: BannerTone;
  icon: ReactNode;
  title: string;
  description: string;
  details?: ReactNode;
  status?: SettlementBannerStatus;
  action?: ReactNode;
}

const SettlementStatusBadge = ({
  status,
}: {
  status: SettlementBannerStatus;
}) => {
  switch (status) {
    case "COMPLETED":
      return (
        <Badge
          size="sm"
          variant="soft-success"
          leftIcon={<CheckCircle2 size={13} />}
        >
          Completed
        </Badge>
      );

    case "CANCELLED":
      return (
        <Badge size="sm" variant="soft-error" leftIcon={<Ban size={13} />}>
          Cancelled
        </Badge>
      );

    case "DISPUTED":
      return (
        <Badge
          size="sm"
          variant="soft-warning"
          leftIcon={<AlertCircle size={13} />}
        >
          Disputed
        </Badge>
      );

    default:
      return (
        <Badge size="sm" variant="soft-warning" leftIcon={<Clock3 size={13} />}>
          Pending...
        </Badge>
      );
  }
};

export const SettlementBanner = ({
  tone,
  icon,
  title,
  description,
  details,
  status,
  action,
}: Props) => (
  <div
    role="status"
    aria-live="polite"
    className={cn(
      "flex flex-col gap-3 rounded-theme-xl border p-4 sm:flex-row sm:items-center sm:justify-between",
      TONE_CLASSES[tone].box,
    )}
  >
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-full [&>svg]:size-5",
          TONE_CLASSES[tone].icon,
        )}
      >
        {icon}
      </span>

      <div className="min-w-0">
        <p className="font-semibold text-theme-text">{title}</p>
        <div className="text-sm text-theme-text-muted">{description}</div>
        {details && <div className="mt-3">{details}</div>}
      </div>
    </div>

    {(status || action) && (
      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
        {status && <SettlementStatusBadge status={status} />}
        {action}
      </div>
    )}
  </div>
);
