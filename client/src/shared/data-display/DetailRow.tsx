import type { ReactNode } from "react";

interface Props {
  label: string;
  children: ReactNode;
}

// Use it inside a <dl>
export const DetailRow = ({ label, children }: Props) => (
  <div className="min-w-0 space-y-1.5 rounded-theme-md border border-theme-border bg-theme-surface p-3.5">
    <dt className="text-xs font-medium text-theme-text-muted">{label}</dt>
    <dd className="min-w-0 wrap-break-word text-sm font-medium text-theme-text">
      {children}
    </dd>
  </div>
);
