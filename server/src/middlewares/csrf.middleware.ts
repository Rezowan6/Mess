import type { NextFunction, Request, Response } from "express";

import { env } from "@/configs/env.js";
import { ApiError } from "@/utils/ApiError.js";

const expectedOrigin = new URL(env.FRONTEND_URL).origin;

export const authCsrfProtection = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (req.get("origin") !== expectedOrigin) {
    next(new ApiError(403, "Invalid request origin"));
    return;
  }

  if (req.get("x-requested-with") !== "XMLHttpRequest") {
    next(new ApiError(403, "Missing CSRF request header"));
    return;
  }

  next();
};
