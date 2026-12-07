import { Skeleton } from "@/shared/components/feedback/Skeleton";

interface Props {
  count?: number;
}

export const PricingCardsSkeleton = ({ count = 3 }: Props) => {
  return (
    <div aria-busy="true" className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="rounded-theme-xl border border-theme-border bg-theme-card p-6 shadow-theme-sm"
        >
          <div className="space-y-5">
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-10 w-40" />

            <div className="space-y-3 border-t border-theme-border pt-4">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-28" />
            </div>

            <Skeleton className="h-10 w-full rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
};
