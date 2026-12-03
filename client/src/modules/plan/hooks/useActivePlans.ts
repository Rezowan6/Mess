import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/shared/constants/queryKeys";
import { planApi } from "../api/plan.api";

export const useActivePlans = () => {
  return useQuery({
    queryKey: queryKeys.plans.active,
    queryFn: planApi.getActive,
    staleTime: 5 * 60 * 1000,
  });
};
