import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { useLogin } from "../hooks/useLogin";

import { ActionLink } from "@/shared/components/ui/ActionLink";
import { Button } from "@/shared/components/ui/Button";
import { PasswordInput } from "@/shared/components/ui/PasswordInput";
import { ROUTES } from "@/shared/constants/routes";
import { FormInput } from "@/shared/forms/FormInput";
import { useFormFieldStatus } from "@/shared/hooks/useFormFieldStatus";
import { loginSchema, type ILoginFormData } from "../schemas/auth.schema";

export const LoginForm = () => {
  const { mutate, isPending } = useLogin();

  const {
    register,
    reset,
    handleSubmit,
    control,
    getFieldState,
    formState: { errors },
  } = useForm<ILoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const passwordStatus = useFormFieldStatus({
    control,
    getFieldState,
    name: "password",
  });

  const onSubmit = (data: ILoginFormData) => {
    mutate(data, {
      onSuccess: () => {
        reset();
      },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Email */}
      <FormInput<ILoginFormData>
        control={control}
        getFieldState={getFieldState}
        name="email"
        label="Email"
        type="email"
        showRequiredIndicator
        placeholder="Enter your email"
        error={errors.email?.message}
        registration={register("email")}
      />

      {/* Password */}
      <PasswordInput
        label="Password"
        placeholder="Enter your password"
        error={errors.password?.message}
        showRequiredIndicator
        isValid={passwordStatus.isValid}
        {...register("password")}
      />

      <Button
        type="submit"
        variant="success"
        disabled={isPending}
        className="w-full"
        loading={isPending}
        loadingText="Singing In..."
      >
        Sign In
      </Button>

      <ActionLink to={`${ROUTES.REGISTER}`}>Create Account</ActionLink>
    </form>
  );
};
