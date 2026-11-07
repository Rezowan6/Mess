import { Trash2 } from "lucide-react";
import { useMemo, type ChangeEvent } from "react";

import { Button } from "@/shared/components/ui/Button";
import { Select } from "@/shared/components/ui/Select";
import { PERMISSIONS } from "@/shared/constants/permissions";
import { ROLES } from "@/shared/constants/roles";
import { ROLE_OPTIONS } from "@/shared/constants/selectOptions";
import { RecordDeleteMessage } from "@/shared/data-display/RecordDeleteMessage";
import { useRBAC } from "@/shared/hooks/useRBAC";
import { useConfirmStore } from "@/shared/store/confirm.store";

import { useRemoveMember } from "../hooks/useRemoveMember";
import { useUpdateRole } from "../hooks/useUpdateRole";
import type { ITenantMember } from "../types/userManagement.types";

interface Props {
  member: ITenantMember;
}

export const MemberActions = ({ member }: Props) => {
  const openConfirm = useConfirmStore((state) => state.openConfirm);
  const setLoading = useConfirmStore((state) => state.setLoading);

  const { can, role } = useRBAC();

  const updateRole = useUpdateRole();
  const removeMutation = useRemoveMember();

  const roleOptions = useMemo(() => {
    const options =
      role === ROLES.ADMIN
        ? ROLE_OPTIONS
        : ROLE_OPTIONS.filter((item) => item.value !== ROLES.ADMIN);

    // The member's current role must always be in the list
    const currentRoleExists = options.some(
      (item) => String(item.value) === String(member.role),
    );

    if (!currentRoleExists && member.role) {
      return [{ label: member.role, value: member.role }, ...options];
    }

    return options;
  }, [role, member.role]);

  const memberName = member.user?.name ?? "this member";

  const getRoleLabel = (value: string) =>
    roleOptions.find((item) => String(item.value) === value)?.label ?? value;

  const handleRoleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextRole = event.target.value;

    if (nextRole === member.role) return;

    openConfirm({
      title: "Change Role",
      message: (
        <RecordDeleteMessage
          description="Are you sure you want to change the role of this member?"
          details={[
            { label: "Member", value: memberName, highlight: true },
            { label: "Current role", value: getRoleLabel(member.role) },
            { label: "New role", value: getRoleLabel(nextRole) },
          ]}
        />
      ),
      onConfirm: async () => {
        try {
          setLoading(true);
          await updateRole.mutateAsync({ id: member.id, role: nextRole });
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const handleRemove = () =>
    openConfirm({
      title: "Remove Member",
      message: (
        <RecordDeleteMessage
          description="Are you sure you want to remove this member from the mess?"
          details={[
            { label: "Member", value: memberName, highlight: true },
            { label: "Role", value: getRoleLabel(member.role ?? "member") },
          ]}
        />
      ),
      onConfirm: async () => {
        try {
          setLoading(true);
          await removeMutation.mutateAsync(member.id);
        } finally {
          setLoading(false);
        }
      },
    });

  return (
    <div className="flex items-center gap-4">
      {can(PERMISSIONS.USER_UPDATE) && (
        <Select
          size="sm"
          fullWidth={false}
          className="min-w-24"
          aria-label={`Role of ${memberName}`}
          value={member.role}
          options={roleOptions}
          disabled={updateRole.isPending}
          onChange={handleRoleChange}
        />
      )}

      {can(PERMISSIONS.USER_DELETE) && (
        <Button
          unstyled
          aria-label={`Remove ${memberName}`}
          leftIcon={<Trash2 />}
          className="text-theme-danger"
          onClick={handleRemove}
        />
      )}
    </div>
  );
};
