import { cn } from "@/shared/utils/cn";

interface PageLoaderProps {
  className?: string;
}

export const InitPageLoader = ({ className }: PageLoaderProps) => {
  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center bg-theme-background",
        className,
      )}
    >
      <img
        src="/SmartMessLoadingScreen.png"
        alt="Smart Mess Loading"
        role="status"
        className="w-70 max-w-[75vw] animate-pulse object-contain sm:w-80"
      />
    </div>
  );
};
