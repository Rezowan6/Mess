import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/api.types";

import type {
  ISettlementConfirmationActionPayload,
  ISettlementConfirmationDetailResponse,
  ISettlementConfirmationListParams,
  ISettlementConfirmationListResponse,
  ISettlementConfirmationRecord,
} from "../types/settlementConfirmation.types";

export const settlementConfirmationApi = {
  getMy: async (params: ISettlementConfirmationListParams = {}) => {
    const { data } = await API.get<ISettlementConfirmationListResponse>(
      API_ENDPOINTS.SETTLEMENT_CONFIRMATION.MY,
      { params },
    );

    return data;
  },

  getBySettlement: async (
    settlementId: string | number,
    params: ISettlementConfirmationListParams = {},
  ) => {
    const { data } = await API.get<ISettlementConfirmationListResponse>(
      API_ENDPOINTS.SETTLEMENT_CONFIRMATION.HISTORY(settlementId),
      { params },
    );

    return data;
  },

  getById: async (id: string | number) => {
    const { data } = await API.get<ISettlementConfirmationDetailResponse>(
      API_ENDPOINTS.SETTLEMENT_CONFIRMATION.BY_ID(id),
    );

    return data;
  },

  markPaid: async (
    settlementId: string | number,
    payload: ISettlementConfirmationActionPayload,
  ) => {
    const { data } = await API.post<ApiResponse<ISettlementConfirmationRecord>>(
      API_ENDPOINTS.SETTLEMENT_CONFIRMATION.MARK_PAID(settlementId),
      payload,
    );

    return data;
  },

  confirmReceived: async (
    settlementId: string | number,
    payload: ISettlementConfirmationActionPayload,
  ) => {
    const { data } = await API.post<ApiResponse<ISettlementConfirmationRecord>>(
      API_ENDPOINTS.SETTLEMENT_CONFIRMATION.CONFIRM_RECEIVED(settlementId),
      payload,
    );

    return data;
  },

  approveManagerPayment: async (
    settlementId: string | number,
    payload: ISettlementConfirmationActionPayload,
  ) => {
    const { data } = await API.post<ApiResponse<ISettlementConfirmationRecord>>(
      API_ENDPOINTS.SETTLEMENT_CONFIRMATION.APPROVE_MANAGER_PAYMENT(
        settlementId,
      ),
      payload,
    );

    return data;
  },

  reject: async (
    settlementId: string | number,
    payload: ISettlementConfirmationActionPayload,
  ) => {
    const { data } = await API.post<ApiResponse<ISettlementConfirmationRecord>>(
      API_ENDPOINTS.SETTLEMENT_CONFIRMATION.REJECT(settlementId),
      payload,
    );

    return data;
  },

  dispute: async (
    settlementId: string | number,
    payload: ISettlementConfirmationActionPayload,
  ) => {
    const { data } = await API.post<ApiResponse<ISettlementConfirmationRecord>>(
      API_ENDPOINTS.SETTLEMENT_CONFIRMATION.DISPUTE(settlementId),
      payload,
    );

    return data;
  },
};

export type SettlementConfirmationListResult = Awaited<
  ReturnType<typeof settlementConfirmationApi.getMy>
>;
export type SettlementConfirmationDetailResult = Awaited<
  ReturnType<typeof settlementConfirmationApi.getById>
>;
