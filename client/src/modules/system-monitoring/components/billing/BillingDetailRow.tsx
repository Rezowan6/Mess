import type { ReactNode } from "react";

import { cn } from "@/shared/utils/cn";

interface Props {
  label: string;
  value: ReactNode;
  className?: string;
  mono?: boolean;
}

export const BillingDetailRow = ({
  label,
  value,
  className,
  mono = false,
}: Props) => {
  return (
    <div
      className={cn(
        "flex flex-col gap-0.5 border-b border-theme-border-subtle py-2 last:border-b-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4",
        className,
      )}
    >
      <dt className="shrink-0 text-xs text-theme-text-muted">{label}</dt>
      <dd
        className={cn(
          "min-w-0 break-all text-sm text-theme-text sm:text-right",
          mono && "font-mono text-xs",
        )}
      >
        {value ?? "—"}
      </dd>
    </div>
  );
};
