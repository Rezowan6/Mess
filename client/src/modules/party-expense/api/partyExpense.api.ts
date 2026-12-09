import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/api.types";
import type {
  ICreatePartyExpense,
  IPartyExpense,
  IPartyExpenseMember,
  IPartyExpenseParams,
} from "../types/partyExpense.types";

export const partyExpenseApi = {
  getAll: async (
    params: IPartyExpenseParams,
    signal?: AbortSignal,
  ): Promise<ApiResponse<IPartyExpense[]>> => {
    const { data } = await API.get<ApiResponse<IPartyExpense[]>>(
      API_ENDPOINTS.PARTY_EXPENSE.LIST,
      { params, signal },
    );

    return data;
  },

  getMembers: async (
    id: number,
    search: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<IPartyExpenseMember[]>> => {
    const { data } = await API.get<ApiResponse<IPartyExpenseMember[]>>(
      API_ENDPOINTS.PARTY_EXPENSE.MEMBERS(id),
      { params: { search }, signal },
    );

    return data;
  },

  create: async (
    payload: ICreatePartyExpense,
  ): Promise<ApiResponse<IPartyExpense>> => {
    const { data } = await API.post<ApiResponse<IPartyExpense>>(
      API_ENDPOINTS.PARTY_EXPENSE.CREATE,
      payload,
    );

    return data;
  },

  update: async (
    id: number,
    payload: Partial<ICreatePartyExpense>,
  ): Promise<ApiResponse<IPartyExpense>> => {
    const { data } = await API.patch<ApiResponse<IPartyExpense>>(
      `${API_ENDPOINTS.PARTY_EXPENSE.LIST}/${id}`,
      payload,
    );

    return data;
  },

  delete: async (id: number): Promise<ApiResponse<null>> => {
    const { data } = await API.delete<ApiResponse<null>>(
      `${API_ENDPOINTS.PARTY_EXPENSE.LIST}/${id}`,
    );

    return data;
  },
};
