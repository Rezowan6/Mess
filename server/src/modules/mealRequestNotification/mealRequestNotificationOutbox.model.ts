import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import {
  MealRequestNotificationChannelStatus,
  MealRequestNotificationEventType,
  MealRequestNotificationOutboxStatus,
} from "./mealRequestNotification.constants.js";
import type {
  MealRequestNotificationChannelStatus as MealRequestNotificationChannelStatusValue,
  MealRequestNotificationEventType as MealRequestNotificationEventTypeValue,
  MealRequestNotificationOutboxStatus as MealRequestNotificationOutboxStatusValue,
} from "./mealRequestNotification.constants.js";

export {
  MealRequestNotificationChannelStatus,
  MealRequestNotificationEventType,
  MealRequestNotificationOutboxStatus,
} from "./mealRequestNotification.constants.js";

export class MealRequestNotificationOutbox extends Model<
  InferAttributes<MealRequestNotificationOutbox>,
  InferCreationAttributes<MealRequestNotificationOutbox>
> {
  declare id: CreationOptional<number>;
  declare eventKey: string;
  declare eventType: MealRequestNotificationEventTypeValue;
  declare mealRequestId: number | null;
  declare tenantId: number;
  declare mealSessionId: number;
  declare userId: number;
  declare actorId: number | null;
  declare actorType: "user" | "system";
  declare notificationType: string;
  declare title: string;
  declare message: string;

  declare status: CreationOptional<MealRequestNotificationOutboxStatusValue>;
  declare attempts: CreationOptional<number>;
  declare availableAt: CreationOptional<Date>;
  declare lockedBy: CreationOptional<string | null>;
  declare lockedAt: CreationOptional<Date | null>;
  declare leaseExpiresAt: CreationOptional<Date | null>;
  declare notificationId: CreationOptional<number | null>;
  declare lastError: CreationOptional<string | null>;
  declare completedAt: CreationOptional<Date | null>;

  declare realtimeStatus: CreationOptional<MealRequestNotificationChannelStatusValue>;
  declare realtimeAttempts: CreationOptional<number>;
  declare realtimeAvailableAt: CreationOptional<Date>;
  declare realtimeLockedBy: CreationOptional<string | null>;
  declare realtimeLockedAt: CreationOptional<Date | null>;
  declare realtimeLeaseExpiresAt: CreationOptional<Date | null>;
  declare realtimeLastError: CreationOptional<string | null>;
  declare realtimeCompletedAt: CreationOptional<Date | null>;

  declare pushStatus: CreationOptional<MealRequestNotificationChannelStatusValue>;
  declare pushAttempts: CreationOptional<number>;
  declare pushAvailableAt: CreationOptional<Date>;
  declare pushLockedBy: CreationOptional<string | null>;
  declare pushLockedAt: CreationOptional<Date | null>;
  declare pushLeaseExpiresAt: CreationOptional<Date | null>;
  declare pushLastError: CreationOptional<string | null>;
  declare pushCompletedAt: CreationOptional<Date | null>;

  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

MealRequestNotificationOutbox.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    eventKey: {
      type: DataTypes.STRING(191),
      allowNull: false,
      unique: true,
      field: "event_key",
    },
    eventType: {
      type: DataTypes.ENUM(...Object.values(MealRequestNotificationEventType)),
      allowNull: false,
      field: "event_type",
    },
    mealRequestId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      field: "meal_request_id",
    },
    tenantId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "tenant_id",
    },
    mealSessionId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "meal_session_id",
    },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "user_id",
    },
    actorId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      field: "actor_id",
    },
    actorType: {
      type: DataTypes.ENUM("user", "system"),
      allowNull: false,
      field: "actor_type",
    },
    notificationType: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: "notification_type",
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(
        ...Object.values(MealRequestNotificationOutboxStatus),
      ),
      allowNull: false,
      defaultValue: MealRequestNotificationOutboxStatus.PENDING,
    },
    attempts: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    availableAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "available_at",
    },
    lockedBy: {
      type: DataTypes.STRING(128),
      allowNull: true,
      field: "locked_by",
    },
    lockedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "locked_at",
    },
    leaseExpiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "lease_expires_at",
    },
    notificationId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      field: "notification_id",
    },
    lastError: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "last_error",
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "completed_at",
    },
    realtimeStatus: {
      type: DataTypes.ENUM(
        ...Object.values(MealRequestNotificationChannelStatus),
      ),
      allowNull: false,
      defaultValue: MealRequestNotificationChannelStatus.PENDING,
      field: "realtime_status",
    },
    realtimeAttempts: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "realtime_attempts",
    },
    realtimeAvailableAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "realtime_available_at",
    },
    realtimeLockedBy: {
      type: DataTypes.STRING(128),
      allowNull: true,
      field: "realtime_locked_by",
    },
    realtimeLockedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "realtime_locked_at",
    },
    realtimeLeaseExpiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "realtime_lease_expires_at",
    },
    realtimeLastError: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "realtime_last_error",
    },
    realtimeCompletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "realtime_completed_at",
    },
    pushStatus: {
      type: DataTypes.ENUM(
        ...Object.values(MealRequestNotificationChannelStatus),
      ),
      allowNull: false,
      defaultValue: MealRequestNotificationChannelStatus.PENDING,
      field: "push_status",
    },
    pushAttempts: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "push_attempts",
    },
    pushAvailableAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "push_available_at",
    },
    pushLockedBy: {
      type: DataTypes.STRING(128),
      allowNull: true,
      field: "push_locked_by",
    },
    pushLockedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "push_locked_at",
    },
    pushLeaseExpiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "push_lease_expires_at",
    },
    pushLastError: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "push_last_error",
    },
    pushCompletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "push_completed_at",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "created_at",
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "updated_at",
    },
  },
  {
    sequelize,
    modelName: "MealRequestNotificationOutbox",
    tableName: "meal_request_notification_outbox",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        name: "meal_request_notification_outbox_event_key_unique",
        unique: true,
        fields: ["event_key"],
      },
      {
        name: "meal_notification_outbox_persist_claim_idx",
        fields: ["status", "available_at", "lease_expires_at", "id"],
      },
      {
        name: "meal_notification_outbox_realtime_claim_idx",
        fields: [
          "realtime_status",
          "realtime_available_at",
          "realtime_lease_expires_at",
          "id",
        ],
      },
      {
        name: "meal_notification_outbox_push_claim_idx",
        fields: [
          "push_status",
          "push_available_at",
          "push_lease_expires_at",
          "id",
        ],
      },
      {
        name: "meal_notification_outbox_tenant_session_idx",
        fields: ["tenant_id", "meal_session_id", "created_at"],
      },
    ],
  },
);
