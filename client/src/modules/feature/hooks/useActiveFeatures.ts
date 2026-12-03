import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { featureApi } from "../api/feature.api";

export const useActiveFeatures = () => {
  return useQuery({
    queryKey: [...queryKeys.features.list, "active"] as const,
    queryFn: featureApi.getActive,
    staleTime: 1000 * 60 * 5,
  });
};
