import {
  adminAndManagerAccess,
  allAccess,
  managerAccess,
} from "@/helpers/permission.js";
import express from "express";
import { validate } from "@/middlewares/validate.middleware.js";
import { mealRequestController } from "./mealRequest.controller.js";
import {
  mealRequestApprovalJobIdSchema,
  mealRequestApprovalRangeSchema,
} from "./mealRequest.validation.js";

const router = express.Router();

router.post("/", ...allAccess, mealRequestController.create);

router.post(
  "/create-by-date",
  ...allAccess,
  mealRequestController.createByDate,
);

router.post(
  "/generation-jobs/:jobId/retry",
  ...managerAccess,
  validate({ params: mealRequestApprovalJobIdSchema }),
  mealRequestController.retryGenerationJob,
);

router.get("/approves", ...allAccess, mealRequestController.getApproves);

router.get("/pending/my", ...allAccess, mealRequestController.mypendingRequest);

router.get(
  "/pending-all",
  ...managerAccess,
  mealRequestController.getPendingRequests,
);

router.patch("/approve/:id", ...managerAccess, mealRequestController.approve);

router.patch(
  "/approve-all",
  ...managerAccess,
  mealRequestController.approveAll,
);

router.patch(
  "/approve-all-eligible",
  ...managerAccess,
  mealRequestController.approveAllEligible,
);

router.patch(
  "/approve-range",
  ...managerAccess,
  validate({ body: mealRequestApprovalRangeSchema }),
  mealRequestController.approveRange,
);

router.get(
  "/approval-jobs/:jobId",
  ...managerAccess,
  validate({ params: mealRequestApprovalJobIdSchema }),
  mealRequestController.getApprovalJobProgress,
);

router.post(
  "/approval-jobs/:jobId/retry",
  ...managerAccess,
  validate({ params: mealRequestApprovalJobIdSchema }),
  mealRequestController.retryApprovalJob,
);

router.patch("/reject/:id", ...managerAccess, mealRequestController.reject);

router.get("/rejects", ...managerAccess, mealRequestController.getRejectMeals);

router.delete("/:id", ...allAccess, mealRequestController.parmanetDelete);

export default router;
