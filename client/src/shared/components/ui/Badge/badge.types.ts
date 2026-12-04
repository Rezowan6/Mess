import type { ReactNode } from "react";

export type IBadgeVariant =
  | "success"
  | "accent"
  | "warning"
  | "error"
  | "info"
  | "primary"
  | "secondary"
  | "neutral"
  | "soft-info"
  | "soft-success"
  | "soft-secondary"
  | "soft-warning"
  | "soft-error";

export type BadgeSize = "xs" | "sm" | "md" | "lg";

export type BadgeRounded = "full" | "md" | "sm";

export interface BadgeProps {
  children: ReactNode;
  variant?: IBadgeVariant;
  size?: BadgeSize;
  rounded?: BadgeRounded;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  className?: string;
}
