import {
  CircleCheck,
  CircleX,
  Clock3,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

export type SettlementTone = "info" | "success" | "warning" | "danger";

interface ToneStyle {
  box: string;
  icon: string;
  dot: string;
  Icon: LucideIcon;
}

// Full class names, so Tailwind can find them
export const TONE_STYLES: Record<SettlementTone, ToneStyle> = {
  info: {
    box: "border-theme-info/20 bg-theme-info-soft",
    icon: "text-theme-info",
    dot: "bg-theme-info",
    Icon: Clock3,
  },
  success: {
    box: "border-theme-success/20 bg-theme-success-soft",
    icon: "text-theme-success",
    dot: "bg-theme-success",
    Icon: CircleCheck,
  },
  warning: {
    box: "border-theme-warning/20 bg-theme-warning-soft",
    icon: "text-theme-warning",
    dot: "bg-theme-warning",
    Icon: TriangleAlert,
  },
  danger: {
    box: "border-theme-danger/20 bg-theme-danger-soft",
    icon: "text-theme-danger",
    dot: "bg-theme-danger",
    Icon: CircleX,
  },
};
