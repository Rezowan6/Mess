import { useMutation, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";

import { systemMonitoringApi } from "../api/systemMonitoring.api";

export const useAcknowledgeMonitoringAlert = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => systemMonitoringApi.acknowledgeAlert(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.systemMonitoring.all(),
      });
    },
  });
};
