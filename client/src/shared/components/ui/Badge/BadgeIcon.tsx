import type { ReactNode } from "react";

interface Props {
  icon?: ReactNode;
}

// The icon size follows the text size (em), so it grows together with the text.
// This replaces cloneElement, which worked only for icons that accept a `size` prop.
export const BadgeIcon = ({ icon }: Props) => {
  if (!icon) return null;

  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 [&>svg]:size-[1.1em]"
    >
      {icon}
    </span>
  );
};
