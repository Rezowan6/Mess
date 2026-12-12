import { formatTaka } from "@/shared/utils/format.utils";
import { cn } from "@/shared/utils/cn";

interface Props {
  amount: string | number;
  className?: string;
}

export const BillingAmount = ({ amount, className }: Props) => {
  return (
    <span className={cn("tabular-nums font-medium text-theme-text", className)}>
      {formatTaka(amount)}
    </span>
  );
};
