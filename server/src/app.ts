import cookieParser from "cookie-parser";
import cors from "cors";
import "dotenv/config";
import express, { Application, NextFunction, Request, Response } from "express";
import helmet from "helmet";
import morgan from "morgan";
import fs from "node:fs";
import path from "node:path";
import { env } from "./configs/env.js";

// internal import
import { globalErrorHandler } from "./middlewares/globalErrorHandler.js";
import { createGlobalApiRateLimiter } from "./middlewares/rateLimit.middleware.js";
import {
  moduleSubscriptionAccess,
  moduleSubscriptionAccessWithSystemOwner,
} from "@/middlewares/subscription.middleware.js";
// router:
import {
  auditLogRouter,
  authRouter,
  currentBillRouter,
  dashboardRouter,
  depositRouter,
  eggRateRouter,
  eggRouter,
  expensesRouter,
  featureRouter,
  invitesRouter,
  khalaBillRouter,
  mealEntriesRouter,
  mealPlanningRouter,
  mealPreferenceRouter,
  mealRequestRouter,
  mealSessionRouter,
  mealSettingRouter,
  monthlyChargeRouter,
  monthlyCalculationRouter,
  myProfileRouter,
  noticesRouter,
  notificationRouter,
  partyExpenseRouter,
  paymentMethodRouter,
  paymentRouter,
  planFeatureRouter,
  planRouter,
  ricePaymentRouter,
  riceRouter,
  settlementRouter,
  settlementConfirmationRouter,
  soldProductRouter,
  subscriptionRouter,
  tenantMembershipRouter,
  tenantRoute,
  pushSubscriptionRouter,
  moduleAccessRouter,
  notificationMonitoringRouter,
  systemMonitoringRouter,
} from "@/routes/index.js";

const app: Application = express();

// ------------------- GLOBAL MIDDLEWARE -------------------
app.set("trust proxy", env.TRUST_PROXY);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        imgSrc: ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
      },
    },
  }),
);
app.use("/api", createGlobalApiRateLimiter());
app.use(express.json({ limit: "5mb" }));
app.use(
  express.urlencoded({ extended: true, limit: "5mb", parameterLimit: 1000 }),
);
app.use(cookieParser());

// Logging middleware
if (env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// CORS
app.use(
  cors({
    origin: env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "X-Tenant-ID",
      "X-Meal-Session-ID",
      "Idempotency-Key",
    ],
  }),
);

// ------------- router -------------
app.use("/api/v1/auth", authRouter);

app.use("/api/v1/tenants", tenantRoute);
app.use("/api/v1/invites", invitesRouter);
app.use("/api/v1/tenant-memberships", tenantMembershipRouter);

app.use(
  "/api/v1/meal-sessions",
  ...moduleSubscriptionAccess("mealSession"),
  mealSessionRouter,
);
app.use(
  "/api/v1/meal-requests",
  ...moduleSubscriptionAccess("mealRequest"),
  mealRequestRouter,
);
app.use(
  "/api/v1/meal-entries",
  ...moduleSubscriptionAccess("mealEntry"),
  mealEntriesRouter,
);
app.use(
  "/api/v1/meal-plannings",
  ...moduleSubscriptionAccess("mealPlanning"),
  mealPlanningRouter,
);
app.use(
  "/api/v1/meal-preferences",
  ...moduleSubscriptionAccess("mealPreference"),
  mealPreferenceRouter,
);
app.use(
  "/api/v1/meal-settings",
  ...moduleSubscriptionAccess("mealSetting"),
  mealSettingRouter,
);

app.use(
  "/api/v1/expenses",
  ...moduleSubscriptionAccess("expenses"),
  expensesRouter,
);
app.use(
  "/api/v1/party-expenses",
  ...moduleSubscriptionAccess("partyExpense"),
  partyExpenseRouter,
);
app.use("/api/v1/eggs", ...moduleSubscriptionAccess("egg"), eggRouter);
app.use("/api/v1/rices", ...moduleSubscriptionAccess("rice"), riceRouter);
app.use(
  "/api/v1/rice-payments",
  ...moduleSubscriptionAccess("ricePayment"),
  ricePaymentRouter,
);
app.use("/api/v1/egg-rates", ...moduleSubscriptionAccess("egg"), eggRateRouter);
app.use(
  "/api/v1/sold-products",
  ...moduleSubscriptionAccess("soldProduct"),
  soldProductRouter,
);
app.use(
  "/api/v1/deposits",
  ...moduleSubscriptionAccess("deposit"),
  depositRouter,
);

app.use(
  "/api/v1/monthly-calculations",
  ...moduleSubscriptionAccess("monthlyCalculation"),
  monthlyCalculationRouter,
);
app.use(
  "/api/v1/dashboards",
  ...moduleSubscriptionAccess("dashboard"),
  dashboardRouter,
);
app.use(
  "/api/v1/notices",
  ...moduleSubscriptionAccess("notice"),
  noticesRouter,
);
app.use(
  "/api/v1/notifications",
  ...moduleSubscriptionAccess("notification"),
  notificationRouter,
);

app.use("/api/v1/plans", planRouter);
app.use("/api/v1/features", featureRouter);
app.use("/api/v1/plan-features", planFeatureRouter);
app.use("/api/v1/module-access", moduleAccessRouter);
app.use("/api/v1/subscriptions", subscriptionRouter);
app.use("/api/v1/payments", paymentRouter);

app.use(
  "/api/v1/my-profile",
  ...moduleSubscriptionAccess("myProfile"),
  myProfileRouter,
);
app.use("/api/v1/payment-methods", paymentMethodRouter);
app.use(
  "/api/v1/audit-logs",
  ...moduleSubscriptionAccessWithSystemOwner("auditLog"),
  auditLogRouter,
);
app.use(
  "/api/v1/system-owner/notification-monitoring",
  notificationMonitoringRouter,
);
app.use(
  "/api/v1/settlements",
  ...moduleSubscriptionAccess("settlement"),
  settlementRouter,
);
app.use(
  "/api/v1/settlement-confirmations",
  ...moduleSubscriptionAccess("settlementConfirmation"),
  settlementConfirmationRouter,
);

app.use(
  "/api/v1/current-bills",
  ...moduleSubscriptionAccess("currentBill"),
  currentBillRouter,
);
app.use(
  "/api/v1/khala-bills",
  ...moduleSubscriptionAccess("khalaBill"),
  khalaBillRouter,
);
app.use(
  "/api/v1/monthly-charges",
  ...moduleSubscriptionAccess("monthlyCharge"),
  monthlyChargeRouter,
);

app.use("/api/v1/push-subscriptions", pushSubscriptionRouter);
app.use("/api/v1/system-monitoring", systemMonitoringRouter);
// testing purpose-----

// app.get("/api/test/socket", (req, res) => {
//   const io = getIO();

//   console.log(io.sockets.adapter.rooms);
//   socketService.emitToUser(8, "love", {
//     message: "I Love Allah, I Love Muhammad sol. ﷺ",
//   });

//   res.json({
//     success: true,
//     message: "Socket event emitted.",
//   });
// });

// frontend serve last
const publicDir = path.join(process.cwd(), "public");

// frontend serve last
if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir));

  app.get("/{*any}", (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      return next();
    }

    if (req.path.startsWith("/api")) {
      return next();
    }

    res.sendFile(path.join(publicDir, "index.html"), (err) => {
      if (err) next(err);
    });
  });
}

// ------------------- 404 HANDLER -------------------
app.use((req: Request, res: Response, next: NextFunction) => {
  res.status(404).json({
    success: false,
    message: "Route not found!",
  });
});

// ------------------- 500 GLOBAL ERROR HANDLER -------------------
app.use(globalErrorHandler);
export default app;
