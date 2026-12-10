import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { useInviteMember } from "../hooks/useInviteMember";
import { inviteSchema, type InviteFormValues } from "../schemas/invite.schema";

import { PERMISSIONS } from "@/shared/constants/permissions";
import { ROLES } from "@/shared/constants/roles";
import { ROLE_OPTIONS } from "@/shared/constants/selectOptions";
import { FormInput } from "@/shared/forms/FormInput";
import { FormSelect } from "@/shared/forms/FormSelect";
import { RecordFormModal } from "@/shared/forms/RecordFormModal";

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InviteMemberModal = ({
  isOpen,
  onClose,
}: InviteMemberModalProps) => {
  const inviteMutation = useInviteMember();

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    getFieldState,
    formState: { errors },
  } = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      role: ROLES.MEMBER,
    },
  });

  const onSubmit = (data: InviteFormValues) => {
    inviteMutation.mutate(data, {
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  const selectedRole = useWatch({
    control,
    name: "role",
  });

  return (
    <RecordFormModal
      isOpen={isOpen}
      onClose={onClose}
      title="Invite Member"
      isEdit={false}
      isPending={inviteMutation.isPending}
      onSubmit={handleSubmit(onSubmit)}
      permission={PERMISSIONS.USER_INVITE}
    >
      <FormInput<InviteFormValues>
        name="email"
        control={control}
        showRequiredIndicator
        getFieldState={getFieldState}
        label="Email"
        type="email"
        leftIcon={<Mail size={18} />}
        placeholder="member@email.com"
        error={errors.email?.message}
        registration={register("email")}
      />

      <FormSelect<InviteFormValues>
        name="role"
        control={control}
        getFieldState={getFieldState}
        label="Role"
        required
        options={ROLE_OPTIONS}
        error={errors.role?.message}
        value={selectedRole}
        onChange={(event) =>
          setValue("role", event.target.value as InviteFormValues["role"], {
            shouldValidate: true,
            shouldDirty: true,
          })
        }
        registration={register("role")}
      />
    </RecordFormModal>
  );
};
