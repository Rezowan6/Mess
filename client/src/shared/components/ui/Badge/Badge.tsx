import { cn } from "@/shared/utils/cn";

import { BadgeIcon } from "./BadgeIcon";
import { roundedStyles, sizeStyles, variantStyles } from "./badge.styles";
import type { BadgeProps } from "./badge.types";

export const Badge = ({
  children,
  variant = "neutral",
  size = "md",
  rounded = "full",
  leftIcon,
  rightIcon,
  className,
}: BadgeProps) => {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center gap-[0.35em] border text-center align-middle font-medium capitalize leading-none whitespace-nowrap",
        variantStyles[variant],
        sizeStyles[size],
        roundedStyles[rounded],
        className,
      )}
    >
      <BadgeIcon icon={leftIcon} />

      {children}

      <BadgeIcon icon={rightIcon} />
    </span>
  );
};
