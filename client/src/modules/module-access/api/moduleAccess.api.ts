import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/api.types";
import type { IModuleAccessConfig, IUpdateModuleAccessPayload } from "../types/moduleAccess.types";

export const moduleAccessApi = {
  getAll: async (): Promise<ApiResponse<IModuleAccessConfig[]>> => {
    const { data } = await API.get<ApiResponse<IModuleAccessConfig[]>>(
      API_ENDPOINTS.MODULE_ACCESS.LIST,
    );

    return data;
  },

  getByModuleKey: async (moduleKey: string): Promise<ApiResponse<IModuleAccessConfig>> => {
    const { data } = await API.get<ApiResponse<IModuleAccessConfig>>(
      API_ENDPOINTS.MODULE_ACCESS.BY_MODULE_KEY(moduleKey),
    );

    return data;
  },

  updateAccessMode: async (
    moduleKey: string,
    payload: IUpdateModuleAccessPayload,
  ): Promise<ApiResponse<IModuleAccessConfig>> => {
    const { data } = await API.patch<ApiResponse<IModuleAccessConfig>>(
      API_ENDPOINTS.MODULE_ACCESS.UPDATE_ACCESS_MODE(moduleKey),
      payload,
    );

    return data;
  },
};