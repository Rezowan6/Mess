import { useState } from "react";

import { Button } from "@/shared/components/ui/Button";
import { Textarea } from "@/shared/components/ui/Textarea";

interface Props {
  label?: string;
  placeholder?: string;
  confirmLabel?: string;
  minLength?: number;
  maxLength?: number;
  isLoading?: boolean;
  onSubmit: (reason: string) => void;
  onCancel?: () => void;
}

export const BillingReasonForm = ({
  label = "Reason for this action",
  placeholder = "Describe why this recovery action is required…",
  confirmLabel = "Confirm",
  minLength = 8,
  maxLength = 500,
  isLoading = false,
  onSubmit,
  onCancel,
}: Props) => {
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  const isValid = trimmed.length >= minLength && trimmed.length <= maxLength;

  return (
    <div className="space-y-3">
      <Textarea
        label={label}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={placeholder}
        rows={3}
        maxLength={maxLength}
        disabled={isLoading}
      />
      <p className="text-[11px] text-theme-text-muted">
        {trimmed.length}/{maxLength} characters
        {trimmed.length > 0 && trimmed.length < minLength
          ? ` · minimum ${minLength}`
          : null}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        {onCancel ? (
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
        ) : null}
        <Button
          type="button"
          variant="primary"
          loading={isLoading}
          disabled={!isValid || isLoading}
          onClick={() => onSubmit(trimmed)}
        >
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
};
