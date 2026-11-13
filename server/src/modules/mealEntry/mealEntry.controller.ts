import { getTenantContext } from "@/helpers/getTenantContext.helper.js";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { ApiError } from "@/utils/ApiError.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import { Request, Response } from "express";
import { mealEntryService } from "./mealEntry.service.js";
import { getPaginationQuery } from "@/utils/pagination.util.js";

class MealEntriesController {
  my = asyncHandler(async (req: Request, res: Response) => {
    const { userId, tenantId, mealSessionId } = getTenantContext(req);

    const data = await mealEntryService.my({ tenantId, userId, mealSessionId });

    return sendResponse(res, {
      statusCode: 200,
      message: "My meal featch successfully.",
      data,
    });
  });

  getAllMembersMeal = asyncHandler(async (req: Request, res: Response) => {
    const { mealSessionId, tenantId } = getTenantContext(req);
    const rawUserId = req.query.userId;
    const userId =
      typeof rawUserId === "string" ? Number(rawUserId) : undefined;

    if (
      rawUserId !== undefined &&
      (userId === undefined || !Number.isSafeInteger(userId) || userId < 1)
    ) {
      throw new ApiError(400, "A valid user id is required.");
    }

    const result = await mealEntryService.getAllMembersMeal({
      tenantId,
      mealSessionId,
      ...(userId !== undefined ? { userId } : {}),
      query: getPaginationQuery(req),
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "All members meal featch successfully.",
      data: result.data,
      meta: result.meta,
      extra: { totalMeal: result.totalMeal },
    });
  });

  todayMealEntries = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId } = getTenantContext(req);

    const data = await mealEntryService.todayMealEntries({
      tenantId,
      date: new Date(req.query.date as string),
      query: getPaginationQuery(req),
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Today meal featch successfully.",
      data: data.data,
      meta: data.meta,
      extra: {
        summary: data.summary,
        memberCount: data.memberCount,
      },
    });
  });

  memberSummary = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);

    const data = await mealEntryService.memberSummary({
      tenantId,
      mealSessionId,
      query: getPaginationQuery(req),
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Member meal summary fetched successfully.",
      data: data.data,
      meta: data.meta,
    });
  });

  getMemberMealSummary = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);

    const query = getPaginationQuery(req);

    const mealSummary = await mealEntryService.getMemberMealSummary({
      tenantId,
      mealSessionId,
      query,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Member meal summary fetched successfully",
      data: mealSummary.data,
      meta: mealSummary.meta,
    });
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId, mealSessionId } = getTenantContext(req);

    const expenses = await mealEntryService.create({
      ...req.body,
      tenantId,
      mealSessionId,
      createdBy: userId,
    });

    return sendResponse(res, {
      statusCode: 201,
      message: "Meal Entry created successfully.",
      data: expenses,
    });
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);

    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      throw new ApiError(400, "Valid expense id is required");
    }

    const data = await mealEntryService.update({
      ...req.body,
      id,
      tenantId,
      mealSessionId,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Meal Entry updated successfully.",
      data,
    });
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);

    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      throw new ApiError(400, "Valid expense id is required");
    }

    await mealEntryService.delete({
      id,
      tenantId,
      mealSessionId,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Meal Entry deleted successfully.",
      data: null,
    });
  });
}

export const mealEntryController = new MealEntriesController();
