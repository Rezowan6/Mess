// src/shared/components/data-display/RecordDeleteMessage.tsx

import type { ReactNode } from "react";

interface RecordDeleteMessageProps {
  description: string;
  warning?: string;
  details: {
    label: string;
    value: ReactNode;
    highlight?: boolean;
  }[];
}

export const RecordDeleteMessage = ({
  description,
  warning = "This action cannot be undone.",
  details,
}: RecordDeleteMessageProps) => {
  return (
    <>
      <p className="text-xs text-theme-text-muted">{description}</p>

      <div className="mt-3 space-y-2 rounded-theme-lg border border-theme-border bg-theme-card p-3">
        {details.map((detail) => (
          <p key={detail.label}>
            <span className="text-theme-text-muted">{detail.label}: </span>
            <strong
              className={
                detail.highlight ? "text-theme-success" : "text-theme-text"
              }
            >
              {detail.value}
            </strong>
          </p>
        ))}
      </div>

      <p className="mt-3 text-sm text-theme-warning">{warning}</p>
    </>
  );
};
