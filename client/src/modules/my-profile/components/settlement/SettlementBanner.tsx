import type { ReactNode } from "react";

import { cn } from "@/shared/utils/cn";

type BannerTone = "success" | "warning" | "info";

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
  action?: ReactNode;
}

export const SettlementBanner = ({
  tone,
  icon,
  title,
  description,
  action,
}: Props) => (
  <div
    role="status"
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
        <p className="text-sm text-theme-text-muted">{description}</p>
      </div>
    </div>

    {action && (
      <div className="shrink-0 self-start sm:self-center">{action}</div>
    )}
  </div>
);
