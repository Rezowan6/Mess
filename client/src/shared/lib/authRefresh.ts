import axios from "axios";

import { useAuthStore } from "@/modules/auth/store/auth.store";
import type { IRefreshResponse } from "@/modules/auth/types/auth.types";
import { API_ENDPOINTS } from "@/shared/constants/api";
import { env } from "@/shared/config/env";
import { tokenMemory } from "@/shared/utils/token";
import { broadcastAccessToken } from "./authSync";

const REFRESH_TIMEOUT_MS = 10_000;
const REFRESH_LOCK_NAME = "mess-auth-refresh";

let inFlightRefresh: Promise<string> | null = null;

export const refreshAccessToken = (
  failedToken: string | null = tokenMemory.get(),
): Promise<string> => {
  if (inFlightRefresh) return inFlightRefresh;

  const performRefresh = async (): Promise<string> => {
    const currentToken = tokenMemory.get();

    if (currentToken && currentToken !== failedToken) {
      return currentToken;
    }

    const response = await axios.post<IRefreshResponse>(
      `${env.apiUrl}${API_ENDPOINTS.AUTH.REFRESH}`,
      {},
      {
        withCredentials: true,
        timeout: REFRESH_TIMEOUT_MS,
        headers: {
          "X-Requested-With": "XMLHttpRequest",
        },
      },
    );

    const accessToken = response.data?.data?.accessToken;

    if (typeof accessToken !== "string" || accessToken.length === 0) {
      throw new Error("Refresh endpoint returned no access token");
    }

    useAuthStore.getState().setAccessToken(accessToken);
    broadcastAccessToken(accessToken);

    return accessToken;
  };

  const runWithCrossTabLock = async (): Promise<string> => {
    if (typeof navigator !== "undefined" && navigator.locks) {
      return navigator.locks.request(REFRESH_LOCK_NAME, performRefresh);
    }

    return performRefresh();
  };

  inFlightRefresh = runWithCrossTabLock().finally(() => {
    inFlightRefresh = null;
  });

  return inFlightRefresh;
};

// Only 401 means the session is really invalid.
// 403 (for example the CSRF origin check) must NOT log the user out.
export const isDefinitiveAuthFailure = (error: unknown): boolean =>
  axios.isAxiosError(error) && error.response?.status === 401;
