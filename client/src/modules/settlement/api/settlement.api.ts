import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";

import type {
  ICancelSettlementDto,
  ICreateSettlementDto,
  ICreateSettlementFromCalculationDto,
  IResolveSettlementDisputeDto,
  ISettlement,
  ISettlementDetailResponse,
  ISettlementListParams,
  ISettlementListResponse,
  ISettlementSummaryResponse,
  IUpdateSettlementDto,
  INewSettlementAttemptDto,
} from "../types/settlement.types";

export const settlementApi = {
  getAll: async (
    params: ISettlementListParams = {},
  ): Promise<ISettlementListResponse> => {
    const { data } = await API.get<ISettlementListResponse>(
      API_ENDPOINTS.SETTLEMENT.LIST,
      { params },
    );

    return data;
  },
  createNewAttempt: async (
    id: string | number,
    payload: INewSettlementAttemptDto = {},
  ): Promise<ISettlementDetailResponse> => {
    const { data } = await API.post<ISettlementDetailResponse>(
      API_ENDPOINTS.SETTLEMENT.NEW_ATTEMPT(id),
      payload,
    );
    return data;
  },
  getSummary: async (
    params: Omit<
      ISettlementListParams,
      "page" | "limit" | "sortBy" | "sortOrder" | "search"
    > = {},
  ): Promise<ISettlementSummaryResponse> => {
    const { data } = await API.get<ISettlementSummaryResponse>(
      API_ENDPOINTS.SETTLEMENT.SUMMARY,
      { params },
    );

    return data;
  },

  getMy: async (
    params: ISettlementListParams = {},
  ): Promise<ISettlementListResponse> => {
    const { data } = await API.get<ISettlementListResponse>(
      API_ENDPOINTS.SETTLEMENT.MY,
      { params },
    );

    return data;
  },

  getById: async (id: string | number): Promise<ISettlementDetailResponse> => {
    const { data } = await API.get<ISettlementDetailResponse>(
      API_ENDPOINTS.SETTLEMENT.BY_ID(id),
    );

    return data;
  },

  create: async (
    payload: ICreateSettlementDto,
  ): Promise<ISettlementDetailResponse> => {
    const { data } = await API.post<ISettlementDetailResponse>(
      API_ENDPOINTS.SETTLEMENT.CREATE,
      payload,
    );

    return data;
  },

  createFromCalculation: async (
    payload: ICreateSettlementFromCalculationDto,
  ): Promise<ISettlementDetailResponse> => {
    const { data } = await API.post<ISettlementDetailResponse>(
      API_ENDPOINTS.SETTLEMENT.FROM_CALCULATION,
      payload,
    );

    return data;
  },

  createSelfServiceFromCalculation: async (
    payload: ICreateSettlementFromCalculationDto,
  ): Promise<ISettlementDetailResponse> => {
    const { data } = await API.post<ISettlementDetailResponse>(
      API_ENDPOINTS.SETTLEMENT.SELF_SERVICE_FROM_CALCULATION,
      payload,
    );

    return data;
  },

  update: async (
    id: string | number,
    payload: IUpdateSettlementDto,
  ): Promise<ISettlementDetailResponse> => {
    const { data } = await API.patch<ISettlementDetailResponse>(
      API_ENDPOINTS.SETTLEMENT.UPDATE(id),
      payload,
    );

    return data;
  },

  cancel: async (
    id: string | number,
    payload: ICancelSettlementDto,
  ): Promise<ISettlementDetailResponse> => {
    const { data } = await API.post<ISettlementDetailResponse>(
      API_ENDPOINTS.SETTLEMENT.CANCEL(id),
      payload,
    );

    return data;
  },

  resolveDispute: async (
    id: string | number,
    payload: IResolveSettlementDisputeDto,
  ): Promise<ISettlementDetailResponse> => {
    const { data } = await API.post<ISettlementDetailResponse>(
      API_ENDPOINTS.SETTLEMENT.RESOLVE_DISPUTE(id),
      payload,
    );

    return data;
  },

  escalateDispute: async (
    id: string | number,
    payload: { reason: string },
  ): Promise<ISettlementDetailResponse> => {
    const { data } = await API.post<ISettlementDetailResponse>(
      API_ENDPOINTS.SETTLEMENT.ESCALATE_DISPUTE(id),
      payload,
    );
    return data;
  },

  delete: async (id: string | number): Promise<ISettlementDetailResponse> => {
    const { data } = await API.delete<ISettlementDetailResponse>(
      API_ENDPOINTS.SETTLEMENT.DELETE(id),
    );

    return data;
  },
};

export type SettlementListResult = Awaited<
  ReturnType<typeof settlementApi.getAll>
>;
export type SettlementSummaryResult = Awaited<
  ReturnType<typeof settlementApi.getSummary>
>;
export type SettlementDetailResult = Awaited<
  ReturnType<typeof settlementApi.getById>
>;
export type SettlementMyResult = Awaited<
  ReturnType<typeof settlementApi.getMy>
>;
export type SettlementRecord = ISettlement;
