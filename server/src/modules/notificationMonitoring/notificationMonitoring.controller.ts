import type { Request, Response } from "express";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import { notificationMonitoringService } from "./notificationMonitoring.service.js";
import {
  notificationMonitoringListQuerySchema,
  notificationMonitoringSourceEventParamSchema,
  notificationMonitoringTenantParamSchema,
  notificationMonitoringUserParamSchema,
  notificationMonitoringStageParamSchema,
  notificationMonitoringRetryBatchSchema,
} from "./notificationMonitoring.validation.js";

class NotificationMonitoringController {
  getOverview = asyncHandler(async (req: Request, res: Response) => {
    const query = notificationMonitoringListQuerySchema.parse(req.query);
    const data = await notificationMonitoringService.getOverview(
      req.user.id,
      query,
    );
    return sendResponse(res, {
      statusCode: 200,
      message: "Notification monitoring overview retrieved successfully.",
      data,
    });
  });

  getNotifications = asyncHandler(async (req: Request, res: Response) => {
    const query = notificationMonitoringListQuerySchema.parse(req.query);
    const data = await notificationMonitoringService.getNotifications(
      req.user.id,
      query,
    );
    return sendResponse(res, {
      statusCode: 200,
      message: "Notification monitoring records retrieved successfully.",
      data,
    });
  });

  getNotification = asyncHandler(async (req: Request, res: Response) => {
    const identifier = notificationMonitoringSourceEventParamSchema.parse(
      req.params,
    );
    const data = await notificationMonitoringService.getNotification(
      req.user.id,
      identifier,
    );
    return sendResponse(res, {
      statusCode: 200,
      message: "Notification monitoring record retrieved successfully.",
      data,
    });
  });

  getTenantSummaries = asyncHandler(async (req: Request, res: Response) => {
    const query = notificationMonitoringListQuerySchema.parse(req.query);
    const data = await notificationMonitoringService.getTenantSummaries(
      req.user.id,
      query,
    );
    return sendResponse(res, {
      statusCode: 200,
      message: "Tenant notification summaries retrieved successfully.",
      data,
    });
  });

  getTenantSummary = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId } = notificationMonitoringTenantParamSchema.parse(
      req.params,
    );
    const data = await notificationMonitoringService.getTenantSummary(
      req.user.id,
      tenantId,
      notificationMonitoringListQuerySchema.parse(req.query),
    );
    return sendResponse(res, {
      statusCode: 200,
      message: "Tenant notification summary retrieved successfully.",
      data,
    });
  });

  retryStage = asyncHandler(async (req: Request, res: Response) => {
    const { source, sourceEventId, stage } =
      notificationMonitoringStageParamSchema.parse(req.params);
    const data = await notificationMonitoringService.retryStage(
      req.user.id,
      { source, sourceEventId },
      stage,
      {
        requestId: req.get("x-request-id") ?? null,
        ipAddress: req.ip ?? null,
        userAgent: req.get("user-agent") ?? null,
      },
    );
    return sendResponse(res, {
      statusCode: 200,
      message: "Notification retry queued successfully.",
      data,
    });
  });

  retryBatch = asyncHandler(async (req: Request, res: Response) => {
    const body = notificationMonitoringRetryBatchSchema.parse(req.body);
    const data = await notificationMonitoringService.retryBatch(
      req.user.id,
      body.items,
      {
        requestId: req.get("x-request-id") ?? null,
        ipAddress: req.ip ?? null,
        userAgent: req.get("user-agent") ?? null,
      },
    );
    return sendResponse(res, {
      statusCode: 200,
      message: "Notification retry batch processed.",
      data,
    });
  });

  getMemberHistory = asyncHandler(async (req: Request, res: Response) => {
    const { userId } = notificationMonitoringUserParamSchema.parse(req.params);
    const data = await notificationMonitoringService.getMemberHistory(
      req.user.id,
      userId,
      notificationMonitoringListQuerySchema.parse(req.query),
    );
    return sendResponse(res, {
      statusCode: 200,
      message: "Member notification history retrieved successfully.",
      data,
    });
  });
}

export const notificationMonitoringController =
  new NotificationMonitoringController();
