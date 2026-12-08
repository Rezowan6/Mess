import express from "express";

import {
  managementAccess,
  tenantMemberAccess,
} from "@/helpers/permission.js";

import { membershipController } from "./tenantMembership.controller.js";

const router = express.Router();

router.get("/", ...tenantMemberAccess, membershipController.getMembers);
router.get("/all", ...tenantMemberAccess, membershipController.getAllMembers);
router.patch("/:id/role", ...managementAccess, membershipController.updateRole);
router.delete(
  "/:id",
  ...managementAccess,
  membershipController.deleteMember,
);

export default router;
