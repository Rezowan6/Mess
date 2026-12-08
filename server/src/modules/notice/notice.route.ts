import {
  allAccess,
  managementAccess,
  managerTenantAccess,
  mealSessionManagementAccess,
  tenantMemberAccess,
} from "@/helpers/permission.js";
import express from "express";
import { NoticeController } from "./notice.controller.js";

const router = express.Router();

const controller = new NoticeController();

router.post("/", ...mealSessionManagementAccess, controller.create);

router.get("/", ...allAccess, controller.getAll);

router.get("/:id", ...tenantMemberAccess, controller.getById);

router.patch("/:id", ...managerTenantAccess, controller.update);

router.delete("/:id", ...managementAccess, controller.delete);

export default router;
