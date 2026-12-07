import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

import { useDashboardSessionStore } from "@/modules/dashboard/store/dashboardSession.store";
import { useTenantStore } from "@/modules/tenant/store/tenant.store";
import { API_ENDPOINTS } from "@/shared/constants/api";
import { HEADERS } from "@/shared/constants/headers";
import { env } from "@/shared/config/env";
import { refreshAccessToken, isDefinitiveAuthFailure } from "./authRefresh";
import { tokenMemory } from "@/shared/utils/token";
import { forceLogout } from "@/shared/utils/forceLogout";

const REQUEST_TIMEOUT_MS = 15_000;

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

const AUTH_NO_REFRESH_ENDPOINTS = [
  API_ENDPOINTS.AUTH.LOGIN,
  API_ENDPOINTS.AUTH.REGISTER,
  API_ENDPOINTS.AUTH.REFRESH,
  API_ENDPOINTS.AUTH.LOGOUT,
  API_ENDPOINTS.AUTH.VERIFY_EMAIL_BASE,
];

export const API = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    "Content-Type": "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },
});

API.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return Promise.reject(
      new axios.AxiosError(
        "You are offline. Please check your internet connection.",
        "ERR_NETWORK",
      ),
    );
  }

  const token = tokenMemory.get();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }

  const currentTenant = useTenantStore.getState().currentTenant;
  const mealSessionId = useDashboardSessionStore.getState().mealSessionId;
  const shouldSkipContext = [
    API_ENDPOINTS.AUTH.LOGIN,
    API_ENDPOINTS.AUTH.REFRESH,
    API_ENDPOINTS.AUTH.ME,
    API_ENDPOINTS.INVITE.ACCEPT,
    API_ENDPOINTS.AUTH.VERIFY_EMAIL_BASE,
  ].some((route) => config.url?.includes(route));

  if (currentTenant && !shouldSkipContext) {
    config.headers[HEADERS.TENANT_ID] = currentTenant.tenantId.toString();
  }

  if (currentTenant && mealSessionId && !shouldSkipContext) {
    config.headers[HEADERS.MEAL_SESSION_ID] = mealSessionId.toString();
  }

  return config;
});

API.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      AUTH_NO_REFRESH_ENDPOINTS.some((endpoint) =>
        originalRequest.url?.includes(endpoint),
      )
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const failedToken = tokenMemory.get();
      const accessToken = await refreshAccessToken(failedToken);

      originalRequest.headers.set("Authorization", `Bearer ${accessToken}`);
      return API(originalRequest);
    } catch (refreshError) {
      if (isDefinitiveAuthFailure(refreshError)) {
        forceLogout();
      }

      return Promise.reject(refreshError);
    }
  },
);
