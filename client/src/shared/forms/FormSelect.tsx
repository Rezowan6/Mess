import type { ComponentProps } from "react";
import type {
  Control,
  FieldPath,
  FieldValues,
  UseFormGetFieldState,
  UseFormRegisterReturn,
} from "react-hook-form";

import { Select } from "@/shared/components/ui/Select";
import { useFormFieldStatus } from "@/shared/hooks/useFormFieldStatus";

type FormSelectProps<T extends FieldValues> = Omit<
  ComponentProps<typeof Select>,
  "isValid" | "name"
> & {
  control: Control<T>;
  getFieldState: UseFormGetFieldState<T>;
  name: FieldPath<T>;
  registration?: UseFormRegisterReturn;
};

export const FormSelect = <T extends FieldValues>({
  control,
  getFieldState,
  name,
  registration,
  ...selectProps
}: FormSelectProps<T>) => {
  const status = useFormFieldStatus({
    control,
    getFieldState,
    name,
  });

  return (
    <Select
      {...selectProps}
      {...registration}
      name={name}
      isValid={status.isValid}
    />
  );
};
