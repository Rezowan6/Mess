import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/api.types";

import type {
  ICreatePaymentPayload,
  IPaymentCreateResult,
  IPayment,
  IPaymentVerificationResult,
} from "../types/payment.types";

const normalizePayment = (payment: IPayment): IPayment => ({
  ...payment,
  status: payment.status.toLowerCase() as IPayment["status"],
  gateway: payment.gateway.toUpperCase() as IPayment["gateway"],
});

const normalizePaymentResponse = (
  response: ApiResponse<IPayment>,
): ApiResponse<IPayment> => ({
  ...response,
  data: normalizePayment(response.data),
});

const normalizePaymentListResponse = (
  response: ApiResponse<IPayment[]>,
): ApiResponse<IPayment[]> => ({
  ...response,
  data: response.data.map(normalizePayment),
});

export const paymentApi = {
  create: async (
    payload: ICreatePaymentPayload,
  ): Promise<ApiResponse<IPaymentCreateResult>> => {
    const { idempotencyKey, ...requestPayload } = payload;

    const { data } = await API.post<ApiResponse<IPaymentCreateResult>>(
      API_ENDPOINTS.PAYMENT.CREATE,
      requestPayload,
      {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      },
    );

    return data;
  },

  getAll: async (): Promise<ApiResponse<IPayment[]>> => {
    const { data } = await API.get<ApiResponse<IPayment[]>>(
      API_ENDPOINTS.PAYMENT.LIST,
    );

    return normalizePaymentListResponse(data);
  },

  getById: async (id: number): Promise<ApiResponse<IPayment>> => {
    const { data } = await API.get<ApiResponse<IPayment>>(
      API_ENDPOINTS.PAYMENT.BY_ID(id),
    );

    return normalizePaymentResponse(data);
  },

  getBySubscriptionId: async (
    subscriptionId: number,
  ): Promise<ApiResponse<IPayment[]>> => {
    const { data } = await API.get<ApiResponse<IPayment[]>>(
      API_ENDPOINTS.PAYMENT.BY_SUBSCRIPTION_ID(subscriptionId),
    );

    return normalizePaymentListResponse(data);
  },
  verify: async (
    id: number,
  ): Promise<ApiResponse<IPaymentVerificationResult>> => {
    const { data } = await API.post<ApiResponse<IPaymentVerificationResult>>(
      API_ENDPOINTS.PAYMENT.VERIFY(id),
    );

    return data;
  },
};
