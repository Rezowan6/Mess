import type { Request, Response } from "express";

import asyncHandler from "@/middlewares/asyncHandler.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";

import { getIdParam } from "@/helpers/getIdParam.helper.js";
import { pushSubscriptionService } from "./pushSubscription.service.js";

class PushSubscriptionController {
  subscribe = asyncHandler(async (req: Request, res: Response) => {
    const result = await pushSubscriptionService.subscribe(
      req.user.id,
      req.body,
      req.get("user-agent"),
    );

    sendResponse(res, {
      statusCode: 201,
      message: "Push subscription registered successfully.",
      data: result,
    });
  });

  getMySubscriptions = asyncHandler(async (req: Request, res: Response) => {
    const subscriptions = await pushSubscriptionService.getMySubscriptions(
      req.user.id,
    );

    sendResponse(res, {
      statusCode: 200,
      message: "Device subscriptions retrieved successfully.",
      data: subscriptions,
    });
  });

  unsubscribe = asyncHandler(async (req: Request, res: Response) => {
    await pushSubscriptionService.unsubscribe(req.user.id, req.body);

    sendResponse(res, {
      statusCode: 200,
      message: "Push subscription removed successfully.",
      data: null,
    });
  });

  removeMySubscription = asyncHandler(async (req: Request, res: Response) => {
    const subscriptionId = getIdParam(req);

    await pushSubscriptionService.removeMySubscriptionById(
      req.user.id,
      subscriptionId,
    );

    sendResponse(res, {
      statusCode: 200,
      message: "Device removed successfully.",
      data: null,
    });
  });
}

export const pushSubscriptionController = new PushSubscriptionController();
