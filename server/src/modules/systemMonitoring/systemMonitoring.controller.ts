import asyncHandler from "@/middlewares/asyncHandler.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import type { Request, Response } from "express";
import { systemMonitoringService } from "./systemMonitoring.service.js";
import {
  monitoringJobParamSchema,
  monitoringListQuerySchema,
} from "./systemMonitoring.validation.js";

class SystemMonitoringController {
  overview = asyncHandler(async (_req: Request, res: Response) => {
    const data = await systemMonitoringService.overview();
    return sendResponse(res, {
      statusCode: 200,
      message: "Monitoring overview fetched.",
      data,
    });
  });

  workers = asyncHandler(async (_req: Request, res: Response) => {
    const data = await systemMonitoringService.workers();
    return sendResponse(res, {
      statusCode: 200,
      message: "Workers fetched.",
      data,
    });
  });

  jobs = asyncHandler(async (req: Request, res: Response) => {
    const query = monitoringListQuerySchema.parse(req.query);
    const result = await systemMonitoringService.jobs(query);
    return sendResponse(res, {
      statusCode: 200,
      message: "Jobs fetched.",
      data: result.data,
      meta: result.meta,
    });
  });

  job = asyncHandler(async (req: Request, res: Response) => {
    const params = monitoringJobParamSchema.parse(req.params);
    const data = await systemMonitoringService.job(params.source, params.jobId);
    return sendResponse(res, {
      statusCode: 200,
      message: "Job fetched.",
      data,
    });
  });
}

export const systemMonitoringController = new SystemMonitoringController();
