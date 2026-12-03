import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { queryKeys } from "@/shared/constants/queryKeys";

import { useTenantStore } from "@/modules/tenant/store/tenant.store";

import { authApi } from "../api/auth.api";
import { useAuthStore } from "../store/auth.store";

interface UseMeOptions {
  enabled?: boolean;
}

export const useMe = (options?: UseMeOptions) => {
  const setUser = useAuthStore((state) => state.setUser);
  const currentTenantId = useTenantStore(
    (state) => state.currentTenant?.tenantId,
  );

  const setTenant = useTenantStore((state) => state.setTenant);

  const query = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: authApi.getMe,

    retry: false,
    enabled: options?.enabled,
  });

  useEffect(() => {
    if (query.data) {
      setUser(query.data);

      if (query.data?.tenantMemberships?.length > 0) {
        const memberShip =
          query.data.tenantMemberships.find(
            (item) => item.tenantId === currentTenantId,
          ) ?? query.data.tenantMemberships[0];

        setTenant({
          tenantId: memberShip.tenantId,
          role: memberShip.role,
          tenant: memberShip.tenant,
          status: memberShip.status,
        });
      }
    }
  }, [query.data, query.isError, setUser, setTenant, currentTenantId]);

  return query;
};
