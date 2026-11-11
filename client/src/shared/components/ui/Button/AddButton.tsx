import { Plus } from "lucide-react";
import type { ComponentProps } from "react";

import { Button } from "@/shared/components/ui/Button";
import type { Permission } from "@/shared/constants/permissions";

import { useMealSessionStatus } from "@/shared/hooks/useMealSessionStatus";

type AddButtonProps = Omit<
  ComponentProps<typeof Button>,
  "variant" | "leftIcon" | "permission" | "children"
> & {
  /** Required — an add button must never be shown without permission check */
  permission: Permission;
  label: string;
  /** Optional: show a disabled button while loading instead of hiding completely */
  showWhileLoading?: boolean;
};

export const AddButton = ({
  permission,
  label,
  type = "button",
  showWhileLoading = false,
  disabled,
  ...props
}: AddButtonProps) => {
  const { isOpen, isClosed, isStatusKnown, isLoading, isError } =
    useMealSessionStatus();

  // 1. Explicitly hide when we *know* the session is closed
  if (isClosed) return null;

  // 2. While status is still unknown / loading:
  //    - default behavior: hide (safe)
  //    - optional: show disabled button
  if (!isStatusKnown) {
    if (!showWhileLoading || isError) return null;

    return (
      <Button
        variant="success"
        type={type}
        permission={permission}
        leftIcon={<Plus size={16} />}
        disabled
        {...props}
      >
        {label}
      </Button>
    );
  }

  // 3. Status is known and open → show the button
  if (!isOpen) return null;

  return (
    <Button
      variant="success"
      type={type}
      permission={permission}
      leftIcon={<Plus size={16} />}
      disabled={disabled || isLoading}
      {...props}
    >
      {label}
    </Button>
  );
};
