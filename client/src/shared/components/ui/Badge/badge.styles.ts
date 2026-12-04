import type { BadgeRounded, BadgeSize, IBadgeVariant } from "./badge.types";

// Every variant has a border (transparent for solid ones), so all badges have the same height
export const variantStyles: Record<IBadgeVariant, string> = {
  success: "border-transparent bg-theme-success text-theme-on-brand",
  accent: "border-transparent bg-theme-secondary text-theme-on-brand",
  warning: "border-transparent bg-theme-warning text-theme-on-brand",
  error: "border-transparent bg-theme-danger text-theme-on-brand",
  info: "border-transparent bg-theme-info text-theme-on-brand",
  primary: "border-transparent bg-theme-brand text-theme-on-brand",
  secondary: "border-transparent bg-theme-accent text-theme-on-brand",
  neutral: "border-transparent bg-theme-surface-hover text-theme-text",

  "soft-info": "border-theme-info/20 bg-theme-info-soft text-theme-info",
  "soft-success":
    "border-theme-success/20 bg-theme-success-soft text-theme-success",
  "soft-secondary":
    "border-theme-secondary/20 bg-theme-secondary-soft text-theme-secondary",
  "soft-warning":
    "border-theme-warning/20 bg-theme-warning-soft text-theme-warning",
  "soft-error": "border-theme-danger/20 bg-theme-danger-soft text-theme-danger",
};

// The text size grows with the screen. Padding is in em, so the badge grows with its text.
// Base heights stay the same as before: about 24px, 28px and 32px.
export const sizeStyles: Record<BadgeSize, string> = {
  xs: "px-[0.5em] py-[0.32em] text-[10px] lg:text-[0.7125rem] 2xl:text-sm",
  sm: "px-[0.9em] py-[0.42em] text-xs lg:text-[0.8125rem] 2xl:text-sm",
  md: "px-[1.05em] py-[0.42em] text-sm lg:text-[0.9375rem] 2xl:text-base",
  lg: "px-[1.15em] py-[0.42em] text-base lg:text-[1.0625rem] 2xl:text-lg",
};

export const roundedStyles: Record<BadgeRounded, string> = {
  full: "rounded-full",
  md: "rounded-theme-md",
  sm: "rounded-theme-sm",
};
