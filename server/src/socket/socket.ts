import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { SocketEvent } from "./socket-event.js";
import { createAdapter } from "@socket.io/redis-adapter";
import { createClient } from "redis";

import { env } from "@/configs/env.js";
import { SocketRoom } from "@/helpers/socket-room.js";
import { ApiError } from "@/utils/ApiError.js";

import { MemberStatus } from "@/constans/index.js";
import { MealSession } from "@/modules/mealSession/mealSession.model.js";
import { TenantMembership } from "@/modules/tenantMembership/tenantMembership.model.js";

import { User } from "@/models/index.js";
import { verifyToken } from "@/utils/index.js";
import { isValidJwtUserId } from "@/utils/jwt.util.js";
import { logger } from "@/utils/logger.js";

let io: Server | null = null;
let redisClients:
  | {
      pubClient: ReturnType<typeof createClient>;
      subClient: ReturnType<typeof createClient>;
    }
  | null = null;

export const initSocket = async (server: HttpServer): Promise<Server> => {
  io = new Server(server, {
    cors: {
      origin: env.FRONTEND_URL,
      credentials: true,
    },
  });

  if (env.SOCKET_REDIS_URL) {
    const pubClient = createClient({ url: env.SOCKET_REDIS_URL });
    const subClient = pubClient.duplicate();
    pubClient.on("error", (error) =>
      logger.error({ error }, "Socket.IO Redis publisher error"),
    );
    subClient.on("error", (error) =>
      logger.error({ error }, "Socket.IO Redis subscriber error"),
    );

    try {
      await Promise.all([pubClient.connect(), subClient.connect()]);
      io.adapter(createAdapter(pubClient, subClient));
      redisClients = { pubClient, subClient };
    } catch (error) {
      await Promise.allSettled([pubClient.quit(), subClient.quit()]);
      throw error;
    }
  } else {
    logger.warn(
      "Socket.IO is using its in-memory adapter; configure SOCKET_REDIS_URL for multi-instance delivery",
    );
  }

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error("Authentication required"));
      }

      const decoded = verifyToken<{ id?: unknown }>(
        token,
        env.ACCESS_TOKEN_SECRET,
      );

      if (!isValidJwtUserId(decoded.id)) {
        return next(new Error("Invalid authentication token"));
      }

      const user = await User.findByPk(decoded.id);

      if (!user || user.status !== "active" || !user.isVerified) {
        return next(new Error("User not found"));
      }

      socket.data.userId = user.id;

      next();
    } catch {
      next(new Error("Invalid authentication token"));
    }
  });

  /**
   * New Client Connected
   */
  io.on("connection", (socket) => {
    logger.info("🟢 Client Connected");
    logger.info({ socketId: socket.id }, "Socket connected");

    socket.on(
      SocketEvent.JOIN,
      async (payload: { tenantId: number; mealSessionId?: number }) => {
        const { tenantId, mealSessionId } = payload;
        const userId = socket.data.userId;

        if (!Number.isInteger(tenantId) || tenantId <= 0) {
          socket.emit(SocketEvent.ERROR, {
            message: "Invalid tenant.",
          });
          return;
        }

        const membership = await TenantMembership.findOne({
          where: {
            userId,
            tenantId,
            status: MemberStatus.ACTIVE,
          },
        });

        if (!membership) {
          socket.emit(SocketEvent.ERROR, {
            message: "You are not an active member of this tenant.",
          });
          return;
        }

        if (mealSessionId !== undefined) {
          const mealSession = await MealSession.findOne({
            where: {
              id: mealSessionId,
              tenantId,
            },
          });

          if (!mealSession) {
            socket.emit(SocketEvent.ERROR, {
              message: "Invalid meal session.",
            });
            return;
          }
        }

        socket.join(SocketRoom.user(userId));
        socket.join(SocketRoom.tenant(tenantId));
        socket.join(SocketRoom.tenantUser(tenantId, userId));

        if (mealSessionId !== undefined) {
          socket.join(SocketRoom.mealSession(tenantId, mealSessionId));
        }
      },
    );

    /**
     * Client Disconnected
     */

    socket.on("disconnect", () => {
      logger.info("🔴 Client Disconnected");
      logger.info({ socketId: socket.id }, "Socket disconnected");
    });
  });

  return io;
};

export const closeSocket = async (): Promise<void> => {
  const socketServer = io;
  io = null;
  if (socketServer) {
    await new Promise<void>((resolve) => socketServer.close(() => resolve()));
  }

  const clients = redisClients;
  redisClients = null;
  if (!clients) return;
  await Promise.all([clients.pubClient.quit(), clients.subClient.quit()]);
};

export const getIO = () => {
  if (!io) {
    throw new ApiError(404, "Socket.IO is not initialized.");
  }

  return io;
};
