import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/shared/constants/queryKeys";
import { moduleAccessApi } from "../api/moduleAccess.api";

export const useModuleAccessConfig = (moduleKey: string) => {
  return useQuery({
    queryKey: queryKeys.moduleAccess.detail(moduleKey),
    queryFn: () => moduleAccessApi.getByModuleKey(moduleKey),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: true,
  });
};
