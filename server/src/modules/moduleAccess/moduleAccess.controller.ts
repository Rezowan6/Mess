import type { Request, Response } from "express";

import asyncHandler from "@/middlewares/asyncHandler.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";

import { moduleAccessService } from "./moduleAccess.service.js";

export class ModuleAccessController {
  getAll = asyncHandler(async (_req: Request, res: Response) => {
    const result = await moduleAccessService.getAll();

    sendResponse(res, {
      statusCode: 200,
      message: "Module access configurations retrieved successfully.",
      data: result,
    });
  });

  getByModuleKey = asyncHandler(async (req: Request, res: Response) => {
    const result = await moduleAccessService.getByModuleKey(
      req.params.moduleKey as string,
    );

    sendResponse(res, {
      statusCode: 200,
      message: "Module access configuration retrieved successfully.",
      data: result,
    });
  });

  updateAccessMode = asyncHandler(async (req: Request, res: Response) => {
    const result = await moduleAccessService.updateAccessMode(
      req.params.moduleKey as string,
      req.body,
      {
        actorId: req.context.user.id,
        requestId: req.get("x-request-id") ?? null,
        ipAddress: req.ip ?? null,
        userAgent: req.get("user-agent") ?? null,
      },
    );

    sendResponse(res, {
      statusCode: 200,
      message: "Module access mode updated successfully.",
      data: result,
    });
  });
}
