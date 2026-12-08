import {
  managementAccess,
  managerTenantAccess,
  tenantMemberAccess,
} from "@/helpers/permission.js";
import express from "express";
import { mealSessionController } from "./mealSession.controller.js";

const router = express.Router();

router.post("/", ...managementAccess, mealSessionController.create);
router.get("/", ...tenantMemberAccess, mealSessionController.getCurrentSession);
router.get("/history", ...managerTenantAccess, mealSessionController.getAll);
router.get(
  "/completed",
  ...tenantMemberAccess,
  mealSessionController.getCompletedSessions,
);
router.patch(
  "/:id/close",
  ...managerTenantAccess,
  mealSessionController.close,
);

export default router;
