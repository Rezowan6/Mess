import type { IRegisterFormData } from "../schemas/auth.schema";

interface RegisterField {
  name: keyof IRegisterFormData;
  label: string;
  type: "text" | "email" | "password";
  placeholder: string;
  showRequiredIndicator?: boolean;
}

export const registerFields: RegisterField[] = [
  {
    name: "name",
    label: "Full Name",
    type: "text",
    placeholder: "Enter your full name",
    showRequiredIndicator: true,
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    placeholder: "Enter your email",
    showRequiredIndicator: true,
  },
  {
    name: "password",
    label: "Password",
    type: "password",
    placeholder: "Enter your password",
    showRequiredIndicator: true,
  },
];
