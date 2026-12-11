import { env, sequelize } from "@/configs/index.js";
import { setupAssociations } from "@/models/associations.js";
import { logger } from "@/utils/logger.js";
import "dotenv/config";
import http from "node:http";
import app from "./app.js";
import {
  startAllJobs,
  startNotificationOutboxMemberWorkers,
  stopAllJobs,
} from "./jobs/index.js";
import { closeSocket, initSocket } from "./socket/socket.js";
import {
  closeRateLimitStore,
  connectRateLimitStore,
} from "./middlewares/rateLimit.middleware.js";
import {
  startMealRequestRealtimeRelay,
  stopMealRequestRealtimeRelay,
} from "./jobs/mealRequest/mealRequestRealtimeRelay.worker.js";
import {
  assertMealNotificationDatabaseVersion,
  startMealNotificationRealtimeWorker,
  stopMealNotificationRealtimeWorker,
} from "./jobs/mealRequest/mealNotificationOutbox.worker.js";
import { startNotificationOutboxRealtimeWorker } from "./jobs/notification/notificationOutbox.worker.js";
import { workerRegistry } from "@/modules/systemMonitoring/workers/systemMonitoringWorkerRegistry.service.js";
import {
  startMonitoringAlertScan,
  stopMonitoringAlertScan,
} from "@/modules/systemMonitoring/alerts/monitoringAlert.service.js";

const PORT = env.PORT || 4000;
const SHUTDOWN_TIMEOUT_MS = 10_000;

const httpServer = http.createServer(app);

let isShuttingDown = false;

const startServer = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    await assertMealNotificationDatabaseVersion();
    setupAssociations();

    if (env.PROCESS_ROLE !== "worker") {
      await connectRateLimitStore();
      await initSocket(httpServer);
      await startMealRequestRealtimeRelay();
      workerRegistry.noteStarted("meal-request-realtime-relay", "scheduler");
      startMealNotificationRealtimeWorker();
      startMonitoringAlertScan();
      if (env.PROCESS_ROLE === "api") {
        startNotificationOutboxMemberWorkers();
        startNotificationOutboxRealtimeWorker();
        workerRegistry.noteStarted("notification-outbox-fanout", "outbox");
        workerRegistry.noteStarted("notification-outbox-persistence", "outbox");
        workerRegistry.noteStarted("notification-outbox-realtime", "outbox");
        workerRegistry.noteStarted("meal-notification-realtime", "outbox");
      }
    }

    if (env.PROCESS_ROLE !== "api") {
      startAllJobs();
    }

    if (env.PROCESS_ROLE !== "worker") {
      httpServer.listen(PORT, () => {
        logger.info(
          { port: PORT, processRole: env.PROCESS_ROLE },
          "Server started successfully",
        );
      });
    } else {
      logger.info({ processRole: env.PROCESS_ROLE }, "Worker process started");
    }
  } catch (error) {
    logger.error({ error }, "Server startup failed");

    await closeSocket().catch((closeError: unknown) => {
      logger.error(
        { error: closeError },
        "Failed to close Socket.IO resources",
      );
    });
    await closeRateLimitStore().catch((closeError: unknown) => {
      logger.error(
        { error: closeError },
        "Failed to close rate limiter Redis resources",
      );
    });
    await sequelize.close().catch((closeError: unknown) => {
      logger.error(
        { error: closeError },
        "Failed to close database connection",
      );
    });

    process.exitCode = 1;
  }
};

const shutdown = async (signal: string): Promise<void> => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info({ signal }, "Graceful shutdown initiated");

  const shutdownTimeout = setTimeout(() => {
    logger.error("Graceful shutdown timed out; forcing process exit");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  shutdownTimeout.unref();

  try {
    await Promise.all([
      stopAllJobs(),
      stopMealRequestRealtimeRelay(),
      stopMealNotificationRealtimeWorker(),
    ]);

    await closeSocket();

    if (httpServer.listening) {
      await new Promise<void>((resolve, reject) => {
        httpServer.close((error) => {
          if (error) reject(error);
          else resolve();
        });

        httpServer.closeIdleConnections();
      });
    }

    await closeRateLimitStore();
    await workerRegistry.markAllStopped();
    await stopMonitoringAlertScan();
    await sequelize.close();

    logger.info("HTTP server and database connections closed");
    process.exitCode = 0;
  } catch (error) {
    logger.error({ error }, "Error during graceful shutdown");
    process.exitCode = 1;
  } finally {
    clearTimeout(shutdownTimeout);
  }
};

process.once("SIGINT", () => {
  void shutdown("SIGINT");
});

process.once("SIGTERM", () => {
  void shutdown("SIGTERM");
});

void startServer();
