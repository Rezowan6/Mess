import { Badge } from "@/shared/components/ui/Badge";
import type { ModuleAccessMode } from "../types/moduleAccess.types";

interface Props {
  mode: ModuleAccessMode;
  alwaysFree?: boolean;
}

export const ModuleAccessModeBadge = ({ mode, alwaysFree }: Props) => {
  if (alwaysFree) {
    return (
      <Badge variant="soft-success" size="sm" leftIcon={<span>🔓</span>}>
        Always FREE
      </Badge>
    );
  }

  return mode === "FREE" ? (
    <Badge variant="soft-info" size="sm">
      FREE
    </Badge>
  ) : (
    <Badge variant="soft-warning" size="sm">
      PAID
    </Badge>
  );
};