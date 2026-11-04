import { CheckCircle2, Clock } from "lucide-react";
import { Badge } from "@/shared/components/ui/Badge";

interface SettlementStatusBadgeProps {
  status: "AWAITING_CONFIRMATION" | "COMPLETED" | "CANCELLED" | "DISPUTED";
}

export const SettlementStatusBadge = ({
  status,
}: SettlementStatusBadgeProps) => {
  if (status === "AWAITING_CONFIRMATION") {
    return (
      <Badge size="sm" variant="soft-warning" leftIcon={<Clock size={13} />}>
        Pending...
      </Badge>
    );
  }

  return (
    <Badge
      size="sm"
      variant="soft-success"
      leftIcon={<CheckCircle2 size={13} />}
    >
      Completed
    </Badge>
  );
};
