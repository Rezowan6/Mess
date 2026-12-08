import {
  allAccess,
  managerAccess,
  mealSessionManagementAccess,
} from "@/helpers/permission.js";
import express from "express";
import { mealEntryController } from "./mealEntry.controller.js";

const router = express.Router();

router.get("/", ...allAccess, mealEntryController.getAllMembersMeal);

router.get("/my", ...allAccess, mealEntryController.my);

router.get(
  "/today-meals",
  ...mealSessionManagementAccess,
  mealEntryController.todayMealEntries,
);

router.get("/member-summary", ...allAccess, mealEntryController.memberSummary);

router.get(
  "/members-meal-summary",
  ...mealSessionManagementAccess,
  mealEntryController.getMemberMealSummary,
);

router.post("/", ...managerAccess, mealEntryController.create);

router.patch("/:id", ...managerAccess, mealEntryController.update);

router.delete("/:id", ...managerAccess, mealEntryController.delete);

export default router;
