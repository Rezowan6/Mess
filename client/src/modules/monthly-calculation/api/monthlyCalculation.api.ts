import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/api.types";

import type { IMonthlyCalculation } from "../types/monthlyCalculation.types";

export const monthlyCalculationApi = {
  getCurrent: async (search = "", signal?: AbortSignal) => {
    const { data } = await API.get<ApiResponse<IMonthlyCalculation>>(
      API_ENDPOINTS.MONTHLY_CALCULATION.CURRENT,
      { params: { search }, signal },
    );

    return data;
  },
};
