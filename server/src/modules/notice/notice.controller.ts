import { Request, Response } from "express";

import { sendResponse } from "@/utils/sendResponse.utils.js";

import { getTenantContext } from "@/helpers/getTenantContext.helper.js";
import { getTenantBaseContext } from "@/helpers/getTenantBaseContext.js";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { noticeService } from "./notice.service.js";
import { getIdParam } from "@/helpers/getIdParam.helper.js";

export class NoticeController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId, mealSessionId } = getTenantContext(req);

    const result = await noticeService.create(
      tenantId,
      userId,
      mealSessionId,
      req.body,
    );

    sendResponse(res, {
      statusCode: 201,
      message: "Notice created successfully.",
      data: result,
    });
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);

    const result = await noticeService.getAll(tenantId, mealSessionId);

    sendResponse(res, {
      statusCode: 200,
      message: "Notices retrieved successfully.",
      data: result,
    });
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId } = getTenantBaseContext(req);

    const id = getIdParam(req);

    const result = await noticeService.findById(id, tenantId);

    sendResponse(res, {
      statusCode: 200,
      message: "Notice retrieved successfully.",
      data: result,
    });
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId } = getTenantBaseContext(req);
    const id = getIdParam(req);

    const result = await noticeService.update(id, tenantId, userId, req.body);

    sendResponse(res, {
      statusCode: 200,
      message: "Notice updated successfully.",
      data: result,
    });
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId } = getTenantBaseContext(req);
    const id = getIdParam(req);

    await noticeService.delete(id, tenantId, userId);

    sendResponse(res, {
      statusCode: 200,
      message: "Notice deleted successfully.",
      data: null,
    });
  });
}
