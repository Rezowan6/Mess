import express from "express";

import { tenantCreateAccess } from "@/helpers/permission.js";
import { tenantController } from "./tenant.controller.js";

const router = express.Router();

/**
 * Business rule: any authenticated user may create a tenant (mess).
 * The service layer enforces "one admin-owned mess per user".
 */
router.post("/", ...tenantCreateAccess, tenantController.create);

export default router;
