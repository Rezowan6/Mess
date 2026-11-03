import clsx from "clsx";
import type { TextareaHTMLAttributes } from "react";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const Textarea = ({ className, ...props }: TextareaProps) => {
  return (
    <textarea
      {...props}
      className={clsx(
        "textarea min-h-32 w-full resize-y rounded-theme-md border border-theme-input-border bg-theme-input px-3 py-2 text-sm text-theme-text placeholder:text-theme-text-muted transition-colors duration-200 focus:border-theme-input-focus focus:outline-none focus:ring-2 focus:ring-theme-info-soft disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
    />
  );
};
