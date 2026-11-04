import clsx from "clsx";
import type { TextareaHTMLAttributes } from "react";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

export const Textarea = ({ label, id, className, ...props }: TextareaProps) => {
  const textareaId =
    id || `textarea-${label?.toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={textareaId}
          className="block text-sm font-medium text-theme-text"
        >
          {label}
        </label>
      )}

      <textarea
        {...props}
        id={textareaId}
        className={clsx(
          "textarea min-h-32 w-full resize-y rounded-theme-md border border-theme-input-border bg-theme-input px-3 py-2 text-sm text-theme-text placeholder:text-theme-text-muted transition-colors duration-200 focus:border-theme-input-focus focus:outline-none focus:ring-2 focus:ring-theme-info-soft disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
      />
    </div>
  );
};
