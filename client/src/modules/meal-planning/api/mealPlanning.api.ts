import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";
import type {
  IMealPlanningQuery,
  IRejectableMealType,
} from "../types/mealPlanning.types";

export const mealPlanningApi = {
  getDailyMealPlanning: async (
    query: IMealPlanningQuery,
    signal?: AbortSignal,
  ) => {
    const res = await API.get(API_ENDPOINTS.MEAL_PLANNING.DAILY, {
      params: query,
      signal,
    });

    return res.data;
  },

  rejectMeal: async (
    userId: number,
    meal: IRejectableMealType,
  ) => {
    const res = await API.patch(
      `${API_ENDPOINTS.MEAL_PLANNING.REJECT}/${userId}/reject`,
      { meal },
    );

    return res.data;
  },
};
