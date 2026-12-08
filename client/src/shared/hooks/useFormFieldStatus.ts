import {
  useFormState,
  useWatch,
  type Control,
  type FieldPath,
  type FieldValues,
  type UseFormGetFieldState,
} from "react-hook-form";

interface UseFormFieldStatusProps<T extends FieldValues> {
  control: Control<T>;
  getFieldState: UseFormGetFieldState<T>;
  name: FieldPath<T>;
}

export const useFormFieldStatus = <T extends FieldValues>({
  control,
  getFieldState,
  name,
}: UseFormFieldStatusProps<T>) => {
  const formState = useFormState({
    control,
    name,
  });
  const value = useWatch({
    control,
    name,
  });

  const { error, isDirty, isTouched, invalid } = getFieldState(name, formState);

  const hasInteracted = isDirty || isTouched || formState.isSubmitted;
  const hasValue =
    value !== undefined &&
    value !== null &&
    value !== "" &&
    !(typeof value === "number" && Number.isNaN(value));

  return {
    error: error?.message,
    isValid: !invalid && (hasInteracted || hasValue),
  };
};
