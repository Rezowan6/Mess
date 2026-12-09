import { LoaderIcon } from "lucide-react";

import { cn } from "@/shared/utils/cn";

interface PageLoaderProps {
  className?: string;
}

// Always fixed to the viewport, so the icon never changes position
// no matter where the loader is rendered from.
export const PageLoader = ({ className }: PageLoaderProps) => {
  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center bg-theme-background",
        className,
      )}
    >
      <LoaderIcon
        role="status"
        aria-label="Loading"
        className="size-10 animate-spin text-theme-brand"
      />
    </div>
  );
};
