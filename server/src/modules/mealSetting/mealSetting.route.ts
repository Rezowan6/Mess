import express from "express";

import {
  managementAccess,
  tenantMemberAccess,
} from "@/helpers/permission.js";
import { mealSettingController } from "./mealSetting.controller.js";

const router = express.Router();

router.post("/", ...managementAccess, mealSettingController.create);

router.get("/", ...tenantMemberAccess, mealSettingController.getMySetting);

router.patch("/", ...managementAccess, mealSettingController.update);

export default router;
