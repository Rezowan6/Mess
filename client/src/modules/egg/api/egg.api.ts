import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";

import type { ApiResponse } from "@/shared/types/api.types";
import type { IPaginationParams } from "@/shared/types/pagination.types";
import type { ICreateEggDto, IEgg, IUpdateEggDto } from "../types/egg.types";

export const eggApi = {
  getAll: async (): Promise<ApiResponse<IEgg[]>> => {
    const { data } = await API.get(API_ENDPOINTS.EGG.GET_ALL);

    return data;
  },

  getSummary: async (
    params: IPaginationParams,
    signal?: AbortSignal,
  ): Promise<ApiResponse<IEgg[]>> => {
    const { data } = await API.get<ApiResponse<IEgg[]>>(
      API_ENDPOINTS.EGG.GET_SUMMARY,
      { params, signal },
    );

    return data;
  },

  create: async (payload: ICreateEggDto) => {
    const { data } = await API.post(API_ENDPOINTS.EGG.CREATE, payload);

    return data;
  },

  update: async (id: number, payload: IUpdateEggDto) => {
    const { data } = await API.patch(API_ENDPOINTS.EGG.UPDATE(id), payload);

    return data;
  },

  delete: async (
    id: number,
    payload: {
      memberId: number;
    },
  ) => {
    const { data } = await API.delete(API_ENDPOINTS.EGG.DELETE(id), {
      data: {
        memberId: payload.memberId,
      },
    });

    return data;
  },
};
