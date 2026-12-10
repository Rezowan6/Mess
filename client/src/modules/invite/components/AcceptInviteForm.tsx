import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";

import { useAcceptInvite } from "../hooks/useAcceptInvite";
import {
  acceptInviteSchema,
  type AcceptInviteFormValues,
} from "../schemas/acceptInvite.schema";

import { Button } from "@/shared/components/ui/Button";
import { PasswordInput } from "@/shared/components/ui/PasswordInput";
import { ROUTES } from "@/shared/constants/routes";
import { FormInput } from "@/shared/forms/FormInput";
import { useFormFieldStatus } from "@/shared/hooks/useFormFieldStatus";

export const AcceptInviteForm = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const acceptMutation = useAcceptInvite();

  const {
    register,
    handleSubmit,
    control,
    getFieldState,
    formState: { errors },
  } = useForm<AcceptInviteFormValues>({
    resolver: zodResolver(acceptInviteSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      password: "",
      confirmPassword: "",
    },
  });

  const passwordStatus = useFormFieldStatus({
    control,
    getFieldState,
    name: "password",
  });

  const confirmPasswordStatus = useFormFieldStatus({
    control,
    getFieldState,
    name: "confirmPassword",
  });

  const onSubmit = (data: AcceptInviteFormValues) => {
    if (!token) return;

    acceptMutation.mutate(
      {
        token,
        name: data.name,
        password: data.password,
      },
      {
        onSuccess: () => {
          setTimeout(() => {
            navigate(ROUTES.LOGIN);
          }, 1500);
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <FormInput<AcceptInviteFormValues>
        name="name"
        control={control}
        getFieldState={getFieldState}
        label="Full Name"
        placeholder="Enter your full name"
        showRequiredIndicator
        error={errors.name?.message}
        registration={register("name")}
      />

      <PasswordInput
        label="Password"
        placeholder="Enter your password"
        showRequiredIndicator
        isValid={passwordStatus.isValid}
        error={errors.password?.message}
        {...register("password")}
      />

      <PasswordInput
        label="Confirm Password"
        placeholder="Confirm your password"
        showRequiredIndicator
        isValid={confirmPasswordStatus.isValid}
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      <Button
        type="submit"
        className="w-full"
        loading={acceptMutation.isPending}
        loadingText="Creating Account..."
      >
        Accept Invitation
      </Button>
    </form>
  );
};
