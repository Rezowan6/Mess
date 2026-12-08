import type {
  Control,
  FieldPath,
  FieldValues,
  UseFormGetFieldState,
  UseFormRegisterReturn,
} from "react-hook-form";

import { Input, type InputProps } from "@/shared/components/ui/Input";
import { useFormFieldStatus } from "@/shared/hooks/useFormFieldStatus";

interface FormInputProps<T extends FieldValues> extends Omit<
  InputProps,
  "error" | "isValid"
> {
  control: Control<T>;
  getFieldState: UseFormGetFieldState<T>;
  name: FieldPath<T>;
  registration: UseFormRegisterReturn;
  error?: string;
}

export const FormInput = <T extends FieldValues>({
  control,
  getFieldState,
  name,
  registration,
  error,
  showRequiredIndicator,
  ...inputProps
}: FormInputProps<T>) => {
  const status = useFormFieldStatus({
    control,
    getFieldState,
    name,
  });

  return (
    <Input
      {...inputProps}
      {...registration}
      showRequiredIndicator={showRequiredIndicator}
      error={error}
      isValid={showRequiredIndicator ? status.isValid : undefined}
    />
  );
};
