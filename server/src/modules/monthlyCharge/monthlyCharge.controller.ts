import { getIdParam } from "@/helpers/getIdParam.helper.js";
import { getTenantOnlyContext } from "@/helpers/getTenantOnlyContext.helper.js";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import type { Request, Response } from "express";
import { monthlyChargeService } from "./monthlyCharge.service.js";

class MonthlyChargeController {
  getAll = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId } = getTenantOnlyContext(req);
    const charges = await monthlyChargeService.getAll(tenantId);

    return sendResponse(res, {
      statusCode: 200,
      message: "Monthly charges fetched successfully.",
      data: charges,
    });
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId } = getTenantOnlyContext(req);
    const charge = await monthlyChargeService.create({
      ...req.body,
      tenantId,
      createdBy: userId,
    });

    return sendResponse(res, {
      statusCode: 201,
      message: "Monthly charge created successfully.",
      data: charge,
    });
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId } = getTenantOnlyContext(req);
    const id = getIdParam(req);
    const charge = await monthlyChargeService.update({
      ...req.body,
      id,
      tenantId,
      updatedBy: userId,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Monthly charge updated successfully.",
      data: charge,
    });
  });
}

export const monthlyChargeController = new MonthlyChargeController();
