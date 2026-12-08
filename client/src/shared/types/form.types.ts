export interface InputFieldConfig {
  name: string;
  label: string;
  type: string;
  placeholder?: string;
  leftIcon?: React.ReactNode;
  valueAsNumber?: boolean;
  showRequiredIndicator?: boolean;
}
