import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/shared/constants/queryKeys";
import { moduleAccessApi } from "../api/moduleAccess.api";
import type { IUpdateModuleAccessPayload } from "../types/moduleAccess.types";

export const useUpdateModuleAccessMode = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      moduleKey,
      payload,
    }: {
      moduleKey: string;
      payload: IUpdateModuleAccessPayload;
    }) => moduleAccessApi.updateAccessMode(moduleKey, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.moduleAccess.all,
      });

      queryClient.invalidateQueries({
        queryKey: ["subscriptions"],
      });
    },
  });
};
