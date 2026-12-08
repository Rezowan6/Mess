import {
  useFormState,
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

  const { error, isDirty, isTouched, invalid } = getFieldState(name, formState);

  const hasInteracted = isDirty || isTouched || formState.isSubmitted;

  return {
    error: error?.message,
    isValid: hasInteracted && !invalid,
  };
};
