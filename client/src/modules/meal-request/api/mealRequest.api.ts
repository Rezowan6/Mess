import { API_ENDPOINTS } from "@/shared/constants/api";
import { API } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/api.types";
import type {
  IApproveRangeMealRequestPayload,
  ICreateMealRequestByDatePayload,
  ICreateMealRequestPayload,
  IMealRequestApprovalJobProgress,
  IMyPendingMealReqResponse,
} from "../types/mealRequest.types";

export interface IApprovalJobRequestOptions {
  idempotencyKey?: string;
}

const getApprovalJobRequestConfig = (
  options?: IApprovalJobRequestOptions,
) =>
  options?.idempotencyKey
    ? { headers: { "Idempotency-Key": options.idempotencyKey } }
    : undefined;

export const mealRequestApi = {
  create: async (payload: ICreateMealRequestPayload) => {
    const res = await API.post(API_ENDPOINTS.MEAL_REQUEST.CREATE, payload);

    return res.data;
  },
  createByDate: async (payload: ICreateMealRequestByDatePayload) => {
    const res = await API.post(
      API_ENDPOINTS.MEAL_REQUEST.CREATE_BY_DATE,
      payload,
    );

    return res.data;
  },
  approvedPendingMealReq: async (id: number) => {
    const res = await API.patch(
      API_ENDPOINTS.MEAL_REQUEST.APPROVED_PENDING_REQ(id),
    );

    return res.data;
  },
  approveAllPendingMealReq: async (
    options?: IApprovalJobRequestOptions,
  ): Promise<ApiResponse<IMealRequestApprovalJobProgress>> => {
    const res = await API.patch<ApiResponse<IMealRequestApprovalJobProgress>>(
      API_ENDPOINTS.MEAL_REQUEST.APPROVE_ALL,
      undefined,
      getApprovalJobRequestConfig(options),
    );

    return res.data;
  },

  approveAllEligibleMealReq: async (
    options?: IApprovalJobRequestOptions,
  ): Promise<ApiResponse<IMealRequestApprovalJobProgress>> => {
    const res = await API.patch<ApiResponse<IMealRequestApprovalJobProgress>>(
      API_ENDPOINTS.MEAL_REQUEST.APPROVE_ALL_ELIGIBLE,
      undefined,
      getApprovalJobRequestConfig(options),
    );

    return res.data;
  },

  approveRangeMealReq: async (
    payload: IApproveRangeMealRequestPayload,
    options?: IApprovalJobRequestOptions,
  ): Promise<ApiResponse<IMealRequestApprovalJobProgress>> => {
    const res = await API.patch<ApiResponse<IMealRequestApprovalJobProgress>>(
      API_ENDPOINTS.MEAL_REQUEST.APPROVE_RANGE,
      payload,
      getApprovalJobRequestConfig(options),
    );

    return res.data;
  },

  getApprovalJobProgress: async (
    jobId: number,
  ): Promise<ApiResponse<IMealRequestApprovalJobProgress>> => {
    const res = await API.get<ApiResponse<IMealRequestApprovalJobProgress>>(
      API_ENDPOINTS.MEAL_REQUEST.APPROVAL_JOB_PROGRESS(jobId),
    );

    return res.data;
  },

  retryApprovalJob: async (
    jobId: number,
  ): Promise<ApiResponse<IMealRequestApprovalJobProgress>> => {
    const res = await API.post<ApiResponse<IMealRequestApprovalJobProgress>>(
      API_ENDPOINTS.MEAL_REQUEST.RETRY_APPROVAL_JOB(jobId),
    );

    return res.data;
  },
  rejectPendingMealReq: async (id: number) => {
    const res = await API.patch(
      API_ENDPOINTS.MEAL_REQUEST.REJECT_PENDING_REQ(id),
    );

    return res.data;
  },
  parmanetDeleteMealReq: async (id: number) => {
    const res = await API.delete(
      API_ENDPOINTS.MEAL_REQUEST.PARMANENT_DELETE_REQ(id),
    );

    return res.data;
  },

  getMyPendingMealReq: async (): Promise<IMyPendingMealReqResponse> => {
    const res = await API.get<IMyPendingMealReqResponse>(
      API_ENDPOINTS.MEAL_REQUEST.MY_PENDING_REQ,
    );

    return res.data;
  },
  getAllPendingMealReq: async (): Promise<IMyPendingMealReqResponse> => {
    const res = await API.get<IMyPendingMealReqResponse>(
      API_ENDPOINTS.MEAL_REQUEST.ALL_PENDING_REQ,
    );

    return res.data;
  },
};
