import { mealSessionManagementAccess } from "@/helpers/permission.js";
import express from "express";
import { monthlyCalculationController } from "./monthlyCalculation.controller.js";

const router = express.Router();

router.get(
  "/current",
  ...mealSessionManagementAccess,
  monthlyCalculationController.getCurrentMonthCalculation,
);

export default router;
