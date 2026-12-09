import { getTenantContext } from "@/helpers/getTenantContext.helper.js";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import { Request, Response } from "express";
import { monthlyCalculationService } from "./monthlyCalculation.service.js";

class MonthlyCalculationController {
  getCurrentMonthCalculation = asyncHandler(
    async (req: Request, res: Response) => {
      const { mealSessionId, tenantId, session } = getTenantContext(req);
      if (!session) {
        throw new Error("Meal session not found");
      }
      const search =
        typeof req.query.search === "string" ? req.query.search : "";

      const data = await monthlyCalculationService.getCurrentMonthCalculation({
        tenantId,
        mealSessionId,
        session,
        search,
      });

      return sendResponse(res, {
        statusCode: 200,
        message: "Monthly calculation retrieved successfully.",
        data,
      });
    },
  );
}

export const monthlyCalculationController = new MonthlyCalculationController();
