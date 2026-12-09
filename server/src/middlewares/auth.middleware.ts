import { env } from "@/configs/env.js";
import { User } from "@/models/index.js";
import { ApiError, verifyToken } from "@/utils/index.js";
import { isValidJwtUserId } from "@/utils/jwt.util.js";
import asyncHandler from "./asyncHandler.js";
import jwt from "jsonwebtoken";

/**
 * Idempotent authentication middleware.
 * Skips work when the user is already authenticated on this request
 * (e.g. when app-level subscription access already ran `auth`).
 */
export const auth = asyncHandler(async (req, res, next) => {
  if (req.user) {
    return next();
  }

  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    throw new ApiError(401, "Access token missing");
  }

  const token = /^Bearer ([^\s]+)$/i.exec(authHeader)?.[1];
  if (!token) {
    throw new ApiError(401, "Invalid access token");
  }

  let decoded: { id?: unknown };

  try {
    decoded = verifyToken<{ id?: unknown }>(token, env.ACCESS_TOKEN_SECRET);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new ApiError(401, "Access token expired");
    }

    throw new ApiError(401, "Invalid access token");
  }

  if (!isValidJwtUserId(decoded.id)) {
    throw new ApiError(401, "Invalid access token");
  }

  const user = await User.findByPk(decoded.id, {
    attributes: { exclude: ["password"] },
  });

  if (!user || user.status !== "active" || !user.isVerified) {
    throw new ApiError(401, "User not found");
  }

  req.user = user;

  next();
});
