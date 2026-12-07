import { env } from "@/configs/env.js";
import { User } from "@/models/index.js";
import { ApiError, verifyToken } from "@/utils/index.js";
import asyncHandler from "./asyncHandler.js";
import { TokenExpiredError } from "jsonwebtoken";

export const auth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    throw new ApiError(401, "Access token missing");
  }

  const token = authHeader.split(" ")[1];

  let decoded: { id: number };

  try {
    decoded = verifyToken<{ id: number }>(token!, env.ACCESS_TOKEN_SECRET);
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      throw new ApiError(401, "Access token expired");
    }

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
