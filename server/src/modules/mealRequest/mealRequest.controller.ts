import { getTenantContext } from "@/helpers/getTenantContext.helper.js";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { ApiError } from "@/utils/ApiError.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import { Request, Response } from "express";
import { mealRequestApprovalJobService } from "../mealRequestApprovedJob/mealRequestApprovalJob.service.js";
import { mealRequestService } from "./mealRequest.service.js";
import { mealRequestGenerationJobService } from "../mealRequestGenerationJob/mealRequestGenerationJob.service.js";

export class MealRequestController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const { userId, tenantId, mealSessionId } = getTenantContext(req);

    const mealRequest = await mealRequestService.create({
      payload: req.body,
      userId,
      tenantId,
      mealSessionId,
    });

    return sendResponse(res, {
      statusCode: 201,
      message: "",
      data: mealRequest,
    });
  });

  createByDate = asyncHandler(async (req: Request, res: Response) => {
    const { userId, tenantId, mealSessionId } = getTenantContext(req);

    const mealRequest = await mealRequestService.createByDate({
      ...req.body,
      userId,
      tenantId,
      mealSessionId,
    });

    return sendResponse(res, {
      statusCode: 201,
      message: "Meal request create successfully.",
      data: mealRequest,
    });
  });

  getRejectMeals = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);

    const rejectMeals = await mealRequestService.getRejectMeals({
      tenantId,
      mealSessionId,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Reject Meals retrived successfully.",
      data: rejectMeals,
    });
  });

  getApproves = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);

    const approvedMeal = await mealRequestService.getApproves({
      tenantId,
      mealSessionId,
    });

    return sendResponse(res, {
      statusCode: 201,
      message: "Meal approve request get successfully.",
      data: approvedMeal,
    });
  });

  mypendingRequest = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId, mealSessionId } = getTenantContext(req);

    const mealRequest = await mealRequestService.myPendingRequest({
      tenantId,
      userId,
      mealSessionId,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "My Meal requests fetched successfully.",
      data: mealRequest,
    });
  });

  getPendingRequests = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);

    const mealRequest = await mealRequestService.getPendingRequests({
      tenantId,
      mealSessionId,
    });

    return sendResponse(res, {
      statusCode: 201,
      message: "Pending meal requests fetched successfully.",
      data: mealRequest,
    });
  });

  approveRange = asyncHandler(async (req: Request, res: Response) => {
    const {
      tenantId,
      userId: managerId,
      mealSessionId,
    } = getTenantContext(req);

    const { fromDate, toDate } = req.body;
    const idempotencyKey = req.get("Idempotency-Key");

    const result = await mealRequestService.approveRange({
      tenantId,
      managerId,
      mealSessionId,
      fromDate,
      toDate,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
    });

    return sendResponse(res, {
      statusCode: 202,
      message: "Meal request approval job accepted.",
      data: result,
    });
  });

  approve = asyncHandler(async (req: Request, res: Response) => {
    const {
      tenantId,
      userId: managerId,
      mealSessionId,
    } = getTenantContext(req);

    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      throw new ApiError(400, "Valid request id is required");
    }
    const result = await mealRequestService.approve({
      id,
      tenantId,
      managerId,
      mealSessionId,
    });

    sendResponse(res, {
      statusCode: 200,
      message: "Meal request approved successfully",
      data: result,
    });
  });

  approveAll = asyncHandler(async (req: Request, res: Response) => {
    const {
      tenantId,
      userId: managerId,
      mealSessionId,
    } = getTenantContext(req);
    const idempotencyKey = req.get("Idempotency-Key");
    const result = await mealRequestService.approveAllPending({
      tenantId,
      managerId,
      mealSessionId,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
    });

    return sendResponse(res, {
      statusCode: 202,
      message: "Today's meal request approval job accepted.",
      data: result,
    });
  });

  approveAllEligible = asyncHandler(async (req: Request, res: Response) => {
    const {
      tenantId,
      userId: managerId,
      mealSessionId,
    } = getTenantContext(req);

    const idempotencyKey = req.get("Idempotency-Key");
    const result = await mealRequestService.approveAllEligible({
      tenantId,
      managerId,
      mealSessionId,
      ...(idempotencyKey !== undefined ? { idempotencyKey } : {}),
    });

    return sendResponse(res, {
      statusCode: 202,
      message: "Eligible meal request approval job accepted.",
      data: result,
    });
  });

  getApprovalJobProgress = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);
    const jobId = Number(req.params.jobId);

    if (!Number.isSafeInteger(jobId) || jobId <= 0) {
      throw new ApiError(400, "Valid approval job id is required.");
    }

    const progress = await mealRequestApprovalJobService.getProgress({
      jobId,
      tenantId,
      mealSessionId,
    });

    return sendResponse(res, {
      statusCode: 200,
      message: "Meal request approval job progress fetched successfully.",
      data: progress,
    });
  });

  retryApprovalJob = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);
    const jobId = Number(req.params.jobId);

    if (!Number.isSafeInteger(jobId) || jobId <= 0) {
      throw new ApiError(400, "Valid approval job id is required.");
    }

    const result = await mealRequestApprovalJobService.retry({
      jobId,
      tenantId,
      mealSessionId,
    });

    return sendResponse(res, {
      statusCode: 202,
      message: "Meal request approval job retry accepted.",
      data: result,
    });
  });

  reject = asyncHandler(async (req: Request, res: Response) => {
    const {
      tenantId,
      userId: managerId,
      mealSessionId,
    } = getTenantContext(req);

    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      throw new ApiError(400, "Valid request id is required");
    }

    const result = await mealRequestService.reject({
      id,
      tenantId,
      mealSessionId,
      managerId,
    });

    sendResponse(res, {
      statusCode: 200,
      message: "Meal request rejected successfully",
      data: result,
    });
  });

  parmanetDelete = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, userId, mealSessionId } = getTenantContext(req);

    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      throw new ApiError(400, "Valid request id is required");
    }

    const result = await mealRequestService.parmanetDelete({
      id,
      tenantId,
      mealSessionId,
      userId,
    });

    sendResponse(res, {
      statusCode: 200,
      message: "Meal request permanently deleted successfully",
      data: result,
    });
  });

  retryGenerationJob = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId, mealSessionId } = getTenantContext(req);

    const jobId = Number(req.params.jobId);

    if (!Number.isSafeInteger(jobId) || jobId <= 0) {
      throw new ApiError(400, "Valid generation job id is required.");
    }

    const result = await mealRequestGenerationJobService.retryFailedJob({
      jobId,
      tenantId,
      mealSessionId,
    });

    return sendResponse(res, {
      statusCode: 202,
      message: "Meal request generation retry accepted.",
      data: result,
    });
  });
}

export const mealRequestController = new MealRequestController();
