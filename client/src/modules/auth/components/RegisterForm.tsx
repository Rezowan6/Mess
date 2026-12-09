import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useRegister } from "../hooks/useRegister";

import { Button } from "@/shared/components/ui/Button";
import { PasswordInput } from "@/shared/components/ui/PasswordInput";
import { FormInput } from "@/shared/forms/FormInput";
import { useFormFieldStatus } from "@/shared/hooks/useFormFieldStatus";

import { registerSchema, type IRegisterFormData } from "../schemas/auth.schema";

import { ActionLink } from "@/shared/components/ui/ActionLink";
import { ROUTES } from "@/shared/constants/routes";
import { registerFields } from "../configs/registerFields";

export const RegisterForm = () => {
  const { mutate, isPending } = useRegister();

  const {
    register,
    reset,
    handleSubmit,
    control,
    getFieldState,
    formState: { errors },
  } = useForm<IRegisterFormData>({
    resolver: zodResolver(registerSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const passwordStatus = useFormFieldStatus({
    control,
    getFieldState,
    name: "password",
  });

  const onSubmit = (data: IRegisterFormData) => {
    mutate(data, {
      onSuccess: () => {
        reset();
      },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {registerFields.map((field) => {
        if (field.type === "password") {
          return (
            <PasswordInput
              key={field.name}
              label={field.label}
              placeholder={field.placeholder}
              error={errors[field.name]?.message}
              showRequiredIndicator={field.showRequiredIndicator}
              isValid={passwordStatus.isValid}
              {...register(field.name)}
            />
          );
        }

        return (
          <FormInput<IRegisterFormData>
            key={field.name}
            control={control}
            getFieldState={getFieldState}
            name={field.name}
            label={field.label}
            type={field.type}
            placeholder={field.placeholder}
            showRequiredIndicator={field.showRequiredIndicator}
            error={errors[field.name]?.message}
            registration={register(field.name)}
          />
        );
      })}

      <Button
        type="submit"
        variant="success"
        className="w-full"
        loading={isPending}
        loadingText="Creating Account..."
        disabled={isPending}
      >
        Create Account
      </Button>
      <ActionLink to={`${ROUTES.LOGIN}`}>Sign In</ActionLink>
    </form>
  );
};
