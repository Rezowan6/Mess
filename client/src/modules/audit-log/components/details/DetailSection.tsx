import type { ReactNode } from "react";

interface Props {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}

export const DetailSection = ({ title, icon, children }: Props) => (
  <section className="space-y-3">
    <div className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="flex h-7 w-7 items-center justify-center rounded-theme-md bg-theme-brand-soft text-theme-brand [&>svg]:size-4"
      >
        {icon}
      </span>

      <h3 className="text-sm font-semibold text-theme-text">{title}</h3>
    </div>

    {children}
  </section>
);
