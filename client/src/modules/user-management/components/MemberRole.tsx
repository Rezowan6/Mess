import { Badge, type IBadgeVariant } from "@/shared/components/ui/Badge";
import type { Role } from "@/shared/constants/roles";
import { toTitleCase } from "@/shared/utils/format.utils";

interface Props {
  role: Role;
}

export const MemberRole = ({ role }: Props) => {
  const roleVariant: Record<Role, IBadgeVariant> = {
    systemOwner: "soft-error",
    admin: "soft-info",
    manager: "soft-secondary",
    member: "soft-warning",
    messMalik: "soft-warning",
    khalaBillManager: "soft-warning",
    currentBillManager: "soft-warning",
  };

  return (
    <Badge variant={roleVariant[role]} size="sm">
      {toTitleCase(role)}
    </Badge>
  );
};
