import { jwtDecode } from "jwt-decode";

let accessToken: string | null = null;

const removeLegacyAuthStorage = (): void => {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem("accessToken");
    window.localStorage.removeItem("auth-storage");
  } catch (error) {
    console.warn("Could not remove legacy auth data from localStorage.", error);
  }
};

removeLegacyAuthStorage();

export const tokenMemory = {
  get: (): string | null => accessToken,
  set: (token: string): void => {
    accessToken = token;
  },
  clear: (): void => {
    accessToken = null;
  },
};

export const isAccessTokenExpired = (token: string): boolean => {
  try {
    const payload = jwtDecode<{ exp?: number }>(token);
    return typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};
