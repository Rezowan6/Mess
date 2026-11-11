import { BaseRepository } from "@/common/repo/base.repository.js";
import { Notification, User } from "@/models/index.js";

import { Op, col, fn } from "sequelize";
import {
  INotificationContext,
  INotificationPaginationContext,
  IUnreadNotificationSummary,
} from "./notification.interface.js";

class NotificationRepository extends BaseRepository<Notification> {
  constructor() {
    super(Notification);
  }
  private getSessionWhere(mealSessionId: number | null) {
    if (mealSessionId === null) {
      return { mealSessionId: null };
    }

    return {
      [Op.or]: [{ mealSessionId }, { mealSessionId: null }],
    };
  }

  async getAll({
    tenantId,
    userId,
    mealSessionId,
    pagination,
  }: INotificationPaginationContext) {
    return this.paginate(
      {
        where: {
          tenantId,
          userId,
          ...this.getSessionWhere(mealSessionId),
        },

        include: [
          {
            model: User,
            association: "creator",
            attributes: ["id", "name", "email", "avatar"],
          },
        ],

        order: [["createdAt", "DESC"]],
      },
      pagination,
    );
  }

  async getById(
    id: number,
    { tenantId, userId, mealSessionId }: INotificationContext,
  ) {
    return this.findOneWithOptions({
      where: {
        id,
        tenantId,
        userId,
        ...this.getSessionWhere(mealSessionId),
      },

      include: [
        {
          association: "creator",
          attributes: ["id", "name", "email", "avatar"],
        },
      ],
    });
  }

  async getUnreadCount({
    tenantId,
    userId,
    mealSessionId,
  }: INotificationContext): Promise<IUnreadNotificationSummary> {
    const result = await Notification.findOne({
      attributes: [
        [fn("COUNT", col("id")), "count"],
        [fn("MAX", col("id")), "latestUnreadNotificationId"],
      ],
      where: {
        tenantId,
        userId,
        ...this.getSessionWhere(mealSessionId),
        isRead: false,
      },
      raw: true,
    });

    const summary = result as unknown as {
      count: number | string;
      latestUnreadNotificationId: number | string | null;
    } | null;

    return {
      count: Number(summary?.count ?? 0),
      latestUnreadNotificationId:
        summary?.latestUnreadNotificationId == null
          ? null
          : Number(summary.latestUnreadNotificationId),
    };
  }

  async markAsRead(
    id: number,
    { tenantId, userId, mealSessionId }: INotificationContext,
  ) {
    return this.update(
      {
        id,
        tenantId,
        userId,
        ...this.getSessionWhere(mealSessionId),
      },
      {
        isRead: true,
      },
    );
  }

  async markAllAsRead({
    tenantId,
    userId,
    mealSessionId,
  }: INotificationContext) {
    return this.update(
      {
        tenantId,
        userId,
        ...this.getSessionWhere(mealSessionId),
        isRead: false,
      },
      {
        isRead: true,
      },
    );
  }

  async remove(
    id: number,
    { tenantId, userId, mealSessionId }: INotificationContext,
  ) {
    return this.delete(
      {
        id,
        tenantId,
        userId,
        ...this.getSessionWhere(mealSessionId),
      },
      {
        force: true,
      },
    );
  }
}

export const notificationRepository = new NotificationRepository();
