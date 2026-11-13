import { env, sequelize } from "@/configs/index.js";
import { setupAssociations } from "@/models/associations.js";
import { logger } from "@/utils/logger.js";
import "dotenv/config";
import http from "node:http";
import app from "./app.js";
import { startAllJobs } from "./jobs/index.js";
import { stopMealRequestApprovalWorker } from "./jobs/mealRequest/mealRequestApproval.worker.js";
import { stopMealRequestGenerationWorker } from "./jobs/mealRequest/mealRequestGeneration.worker.js";
import { initSocket } from "./socket/socket.js";

const PORT = env.PORT || 4000;
const SHUTDOWN_TIMEOUT_MS = 10_000;

const httpServer = http.createServer(app);

let isShuttingDown = false;

const startServer = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    setupAssociations();

    initSocket(httpServer);
    startAllJobs();

    httpServer.listen(PORT, () => {
      logger.info({ port: PORT }, "Server started successfully");
    });
  } catch (error) {
    logger.error({ error }, "Server startup failed");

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
      stopMealRequestApprovalWorker(),
      stopMealRequestGenerationWorker(),
    ]);

    await new Promise<void>((resolve, reject) => {
      httpServer.close((error) => {
        if (error) reject(error);
        else resolve();
      });

      // Close idle keep-alive connections when supported by the Node.js version.
      httpServer.closeIdleConnections();
    });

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
