import asyncHandler from "@/middlewares/asyncHandler.js";
import { ApiError } from "@/utils/ApiError.js";
import { ApiResponse } from "@/utils/ApiResponse.js";
import {
  getRefreshCookieOptions,
  REFRESH_TOKEN_COOKIE_NAME,
  refreshCookieOptions,
} from "@/utils/cookie.util.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import { Request, Response } from "express";
import { authService } from "./auth.service.js";

class AuthController {
  register = asyncHandler(async (req: Request, res: Response) => {
    const data = await authService.register(req.body);

    sendResponse(res, {
      statusCode: 201,
      message: "",
      data,
    });
  });

  verify = asyncHandler(async (req: Request, res: Response) => {
    const { token } = req.params;

    if (typeof token !== "string") {
      throw new ApiError(400, "Verification token is required");
    }

    const data = await authService.verify(token);

    sendResponse(res, {
      statusCode: 201,
      message: "Email verified successfully",
      data,
    });
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const { data, refreshToken, refreshTokenExpiresAt } =
      await authService.login({
        ...req.body,
        ip: req,
        userAgent: req.headers["user-agent"],
      });

    res.cookie(
      REFRESH_TOKEN_COOKIE_NAME,
      refreshToken,
      getRefreshCookieOptions(refreshTokenExpiresAt),
    );

    sendResponse(res, {
      statusCode: 200,
      message: "Login successfully.",
      data,
    });
  });

  refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const token = req.cookies[REFRESH_TOKEN_COOKIE_NAME];

    const { accessToken, refreshToken, refreshTokenExpiresAt } =
      await authService.refreshToken(token);

    res.cookie(
      REFRESH_TOKEN_COOKIE_NAME,
      refreshToken,
      getRefreshCookieOptions(refreshTokenExpiresAt),
    );

    res.status(200).json(
      new ApiResponse(200, "Token refreshed", {
        accessToken,
      }),
    );
  });

  // logout
  logout = asyncHandler(async (req: Request, res: Response) => {
    const refreshToken = req.cookies[REFRESH_TOKEN_COOKIE_NAME];
    const { message } = await authService.logout(refreshToken);

    res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, refreshCookieOptions);

    res.status(200).json(new ApiResponse(200, message, null));
  });

  me = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user.id;

    const user = await authService.getMe(userId);

    res
      .status(200)
      .json(new ApiResponse(200, "User fetched successfully", user));
  });
}

export const authController = new AuthController();
