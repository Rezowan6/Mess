import express from "express";

import { auth } from "@/middlewares/auth.middleware.js";
import { authCsrfProtection } from "@/middlewares/csrf.middleware.js";
import {
  createAuthRateLimiter,
  createLoginAccountRateLimiter,
  createRegisterRateLimiter,
  createVerifyEmailRateLimiter,
} from "@/middlewares/rateLimit.middleware.js";
import { validate } from "@/middlewares/validate.middleware.js";
import { authController } from "./auth.controller.js";
import {
  loginSchema,
  registerSchema,
  verifyEmailParamsSchema,
} from "./auth.validation.js";

const router = express.Router();

const authRateLimiter = createAuthRateLimiter();
const loginAccountRateLimiter = createLoginAccountRateLimiter();
const registerRateLimiter = createRegisterRateLimiter();
const verifyEmailRateLimiter = createVerifyEmailRateLimiter();

router.post(
  "/register",
  registerRateLimiter,
  validate({ body: registerSchema }),
  authController.register,
);

router.post(
  "/verify-email/:token",
  verifyEmailRateLimiter,
  validate({ params: verifyEmailParamsSchema }),
  authController.verify,
);

router.get("/me", auth, authController.me);

router.post(
  "/login",
  authRateLimiter,
  validate({ body: loginSchema }),
  loginAccountRateLimiter,
  authController.login,
);

router.post(
  "/refresh",
  authRateLimiter,
  authCsrfProtection,
  authController.refreshToken,
);

router.post("/logout", authCsrfProtection, authController.logout);

export default router;
