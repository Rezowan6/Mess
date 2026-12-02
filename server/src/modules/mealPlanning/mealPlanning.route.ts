import { Router } from "express";

import { managerAccess } from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import { mealPlanningController } from "./mealPlanning.controller.js";
import { dailyMealPlanningQuerySchema } from "./mealPlanning.validation.js";
import { moduleSubscriptionGuard } from "@/middlewares/subscription.middleware.js";

const router = Router();

router.get(
  "/daily",
  ...managerAccess,
  validate({ query: dailyMealPlanningQuerySchema }),
  moduleSubscriptionGuard("mealPlanning"),
  mealPlanningController.getDailyMealPlanning,
);

router.patch(
  "/:userId/reject",
  ...managerAccess,
  mealPlanningController.rejectMeal,
);

export default router;
