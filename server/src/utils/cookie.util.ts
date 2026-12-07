import type { CookieOptions } from "express";

import { env } from "@/configs/env.js";

export const REFRESH_TOKEN_COOKIE_NAME = "refreshToken";
export const REFRESH_TOKEN_COOKIE_PATH = "/api/v1/auth";

export const refreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: env.COOKIE_SAMESITE,
  path: REFRESH_TOKEN_COOKIE_PATH,
  ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
};

export const getRefreshCookieOptions = (expiresAt: Date): CookieOptions => ({
  ...refreshCookieOptions,
  expires: expiresAt,
  maxAge: Math.max(0, expiresAt.getTime() - Date.now()),
});
