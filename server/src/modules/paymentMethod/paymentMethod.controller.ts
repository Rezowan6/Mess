import { getIdParam } from "@/helpers/getIdParam.helper.js";
import { getTenantBaseContext } from "@/helpers/getTenantBaseContext.js";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import type { Request, Response } from "express";
import { paymentMethodService } from "./paymentMethod.service.js";

class PaymentMethodController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId } = getTenantBaseContext(req);

    const paymentMethod = await paymentMethodService.createPaymentMethod({
      ...req.body,
      tenantId,
      userId,
    });

    return sendResponse(res, {
      statusCode: 201,
      message: "Payment method created successfully.",
      data: paymentMethod,
    });
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId } = getTenantBaseContext(req);

    const paymentMethods = await paymentMethodService.getPaymentMethods(
      tenantId,
      userId,
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Payment methods fetched successfully.",
      data: paymentMethods,
    });
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId } = getTenantBaseContext(req);
    const id = getIdParam(req);

    const paymentMethod = await paymentMethodService.updatePaymentMethod(
      id,
      tenantId,
      userId,
      req.body,
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Payment method updated successfully.",
      data: paymentMethod,
    });
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId } = getTenantBaseContext(req);
    const id = getIdParam(req);

    await paymentMethodService.deletePaymentMethod(id, tenantId, userId);

    return sendResponse(res, {
      statusCode: 200,
      message: "Payment method deleted successfully.",
      data: null,
    });
  });
}

export const paymentMethodController = new PaymentMethodController();
