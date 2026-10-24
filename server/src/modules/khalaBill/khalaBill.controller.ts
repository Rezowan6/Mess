import { getIdParam } from "@/helpers/getIdParam.helper.js";
import { getTenantOnlyContext } from "@/helpers/getTenantOnlyContext.helper.js";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { getCurrentMonthAndYear } from "@/utils/date.util.js";
import { getPaginationQuery } from "@/utils/pagination.util.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import { Request, Response } from "express";
import { khalaBillService } from "./khalaBill.service.js";

class KhalaBillController {
  getMemberKhalaBills = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId } = getTenantOnlyContext(req);
    const query = getPaginationQuery(req);
    const { month, year } = getCurrentMonthAndYear();

    const result = await khalaBillService.getMemberKhalaBills({
      tenantId,
      month: Number(month),
      year: Number(year),
      query,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Khala bills fetched successfully.",
      data: result.data,
      meta: result.meta,
    });
  });

  getDeletedKhalaBills = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId } = getTenantOnlyContext(req);
    const bills = await khalaBillService.getDeletedKhalaBills(tenantId);

    return sendResponse(res, {
      statusCode: 200,
      message: "Deleted khala bills fetched successfully.",
      data: bills,
    });
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId } = getTenantOnlyContext(req);
    const userId = getIdParam(req);
    const { year } = getCurrentMonthAndYear();

    const bills = await khalaBillService.getById({
      tenantId,
      userId,
      year: Number(year),
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Khala bills fetched successfully.",
      data: bills,
    });
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId } = getTenantOnlyContext(req);

    await khalaBillService.create({
      ...req.body,
      tenantId,
      createdBy: userId,
    });

    return sendResponse(res, {
      statusCode: 201,
      message: "Khala bill created successfully.",
      data: null,
    });
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId } = getTenantOnlyContext(req);
    const id = getIdParam(req);

    await khalaBillService.update({
      ...req.body,
      id,
      tenantId,
      createdBy: userId,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Khala bill updated successfully.",
      data: null,
    });
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId } = getTenantOnlyContext(req);
    const id = getIdParam(req);

    await khalaBillService.delete({
      id,
      tenantId,
      createdBy: userId,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Khala bill deleted successfully.",
      data: null,
    });
  });

  restore = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId } = getTenantOnlyContext(req);
    const id = getIdParam(req);

    await khalaBillService.restore({
      id,
      tenantId,
      createdBy: userId,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Khala bill restored successfully.",
      data: null,
    });
  });
}

export const khalaBillController = new KhalaBillController();
