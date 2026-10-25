import { API } from "@/shared/lib/axios";
import { API_ENDPOINTS } from "@/shared/constants/api";
import type {
  ICreateMonthlyChargeDto,
  IMonthlyChargeResponse,
  IMonthlyChargesResponse,
  IUpdateMonthlyChargeDto,
} from "../types/monthlyCharge.types";

export const monthlyChargeApi = {
  getAll: async (): Promise<IMonthlyChargesResponse> => {
    const { data } = await API.get<IMonthlyChargesResponse>(API_ENDPOINTS.MONTHLY_CHARGE.GET_ALL);
    return data;
  },

  create: async (payload: ICreateMonthlyChargeDto): Promise<IMonthlyChargeResponse> => {
    const { data } = await API.post<IMonthlyChargeResponse>(API_ENDPOINTS.MONTHLY_CHARGE.CREATE, payload);
    return data;
  },

  update: async ({ id, payload }: { id: number; payload: IUpdateMonthlyChargeDto }): Promise<IMonthlyChargeResponse> => {
    const { data } = await API.patch<IMonthlyChargeResponse>(API_ENDPOINTS.MONTHLY_CHARGE.UPDATE(id), payload);
    return data;
  },
};
