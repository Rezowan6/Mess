import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { queryKeys } from "@/shared/constants/queryKeys";
import { moduleAccessApi } from "../api/moduleAccess.api";
import type { IUpdateModuleAccessPayload } from "../types/moduleAccess.types";

export const useUpdateModuleAccessMode = () => {
  const queryClient = useQueryClient();
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  return useMutation({
    mutationFn: ({
      moduleKey,
      payload,
    }: {
      moduleKey: string;
      payload: IUpdateModuleAccessPayload;
    }) => moduleAccessApi.updateAccessMode(moduleKey, payload),

    onSuccess: (_data, variables) => {
      // Invalidate module-access configuration queries
      queryClient.invalidateQueries({
        queryKey: queryKeys.moduleAccess.all(tenantId, mealSessionId),
      });

      // Invalidate subscription access snapshot queries (global config change affects tenant effective access)
      queryClient.invalidateQueries({
        queryKey: queryKeys.subscriptions.access(tenantId),
      });
    },
  });
};