import { useTenantStore } from "@/modules/tenant/store/tenant.store";
import { useAuthStore } from "@/modules/auth/store/auth.store";

export const TenantName = () => {
  const currentTenant = useTenantStore((state) => state.currentTenant);
  const user = useAuthStore((state) => state.user);

  return (
    <>
      <h2
        className="bg-linear-to-r
      from-theme-success
      via-theme-accent
      to-theme-brand
      bg-clip-text
      text-xl font-bold
      text-transparent
      bg-[length:200%_auto]
      animate-[gradient_4s_ease_infinite]
      "
      >
        {user?.role === "systemOwner"
          ? "System Owner"
          : (currentTenant?.tenant.name ?? "Select Tenant")}
      </h2>
    </>
  );
};
