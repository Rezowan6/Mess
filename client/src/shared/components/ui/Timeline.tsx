import type { ReactNode } from "react";

export type TimelineTone =
  | "primary"
  | "success"
  | "info"
  | "warning"
  | "danger"
  | "purple"
  | "muted"
  | "secondary"
  | "accent"
  | "neutral";

interface TimelineProps {
  children: ReactNode;
  className?: string;
}

interface TimelineItemProps {
  children: ReactNode;
  tone?: TimelineTone;
  dotClassName?: string;
  className?: string;
}

const DOT_TONE_STYLES: Record<TimelineTone, string> = {
  primary: "bg-theme-brand",
  success: "bg-theme-success",
  info: "bg-theme-info",
  warning: "bg-theme-warning",
  danger: "bg-theme-danger",
  purple: "bg-theme-notice-gradient",
  muted: "bg-theme-text-muted",
  secondary: "bg-theme-secondary",
  accent: "bg-theme-accent",
  neutral: "bg-theme-border",
};

export function Timeline({ children, className }: TimelineProps) {
  return (
    <ol
      className={`relative ml-1.5 space-y-4 border-l border-theme-border ${
        className ?? ""
      }`}
    >
      {children}
    </ol>
  );
}

export function TimelineItem({
  children,
  tone = "primary",
  dotClassName,
  className,
}: TimelineItemProps) {
  return (
    <li className={`relative pl-6 ${className ?? ""}`}>
      <span
        aria-hidden="true"
        className={`absolute -left-1.75 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 border-theme-card ${
          dotClassName ?? DOT_TONE_STYLES[tone]
        }`}
      />

      {children}
    </li>
  );
}
