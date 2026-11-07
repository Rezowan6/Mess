import type { NextFunction, Request, Response } from "express";

import { MealSessionStatus } from "@/modules/mealSession/mealSession.interface.js";
import { ApiError } from "@/utils/ApiError.js";

export const closedMealSession = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const mealSession = req.context?.mealSession;

  if (!mealSession) {
    throw new ApiError(400, "Meal session context not found.");
  }

  if (mealSession.status !== MealSessionStatus.CLOSED) {
    throw new ApiError(
      409,
      "Settlement operations are only allowed after closing the meal session.",
    );
  }

  next();
};
