import express from "express";

import { adminTenantAccess } from "@/helpers/permission.js";
import { inviteController } from "./invite.controller.js";

const router = express.Router();

router.post("/", ...adminTenantAccess, inviteController.send);
router.post("/accept/:token", inviteController.accept);
router.post("/cancel", ...adminTenantAccess, inviteController.cancel);
// router.post("/:id/resend", ...adminAccess, invitesController.resend);

export default router;
