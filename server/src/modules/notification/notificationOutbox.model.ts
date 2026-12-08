import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import {
  NotificationOutboxAudience,
  NotificationOutboxStatus,
} from "./notificationOutbox.constants.js";
import type {
  NotificationOutboxAudience as NotificationOutboxAudienceValue,
  NotificationOutboxStatus as NotificationOutboxStatusValue,
} from "./notificationOutbox.constants.js";
import type {
  RealtimeActionType,
  RealtimeResourceType,
} from "@/socket/realtime.constant.js";

export class NotificationOutbox extends Model<
  InferAttributes<NotificationOutbox>,
  InferCreationAttributes<NotificationOutbox>
> {
  declare id: CreationOptional<number>;
  declare eventKey: string;
  declare parentEventId: CreationOptional<number | null>;
  declare audience: NotificationOutboxAudienceValue;
  declare tenantId: number;
  declare mealSessionId: CreationOptional<number | null>;
  declare userId: CreationOptional<number | null>;
  declare createdBy: CreationOptional<number | null>;
  declare notificationType: string;
  declare title: string;
  declare message: string;
  declare dataUpdatedResource: CreationOptional<RealtimeResourceType | null>;
  declare dataUpdatedAction: CreationOptional<RealtimeActionType | null>;

  declare fanoutCursorMembershipId: CreationOptional<number | null>;
  declare fanoutStatus: CreationOptional<NotificationOutboxStatusValue>;
  declare fanoutAttempts: CreationOptional<number>;
  declare fanoutAvailableAt: CreationOptional<Date>;
  declare fanoutLockedBy: CreationOptional<string | null>;
  declare fanoutLockedAt: CreationOptional<Date | null>;
  declare fanoutLeaseExpiresAt: CreationOptional<Date | null>;
  declare fanoutLastError: CreationOptional<string | null>;
  declare fanoutCompletedAt: CreationOptional<Date | null>;

  declare persistenceStatus: CreationOptional<NotificationOutboxStatusValue>;
  declare persistenceAttempts: CreationOptional<number>;
  declare persistenceAvailableAt: CreationOptional<Date>;
  declare persistenceLockedBy: CreationOptional<string | null>;
  declare persistenceLockedAt: CreationOptional<Date | null>;
  declare persistenceLeaseExpiresAt: CreationOptional<Date | null>;
  declare notificationId: CreationOptional<number | null>;
  declare persistenceLastError: CreationOptional<string | null>;
  declare persistenceCompletedAt: CreationOptional<Date | null>;

  declare realtimeStatus: CreationOptional<NotificationOutboxStatusValue>;
  declare realtimeAttempts: CreationOptional<number>;
  declare realtimeAvailableAt: CreationOptional<Date>;
  declare realtimeLockedBy: CreationOptional<string | null>;
  declare realtimeLockedAt: CreationOptional<Date | null>;
  declare realtimeLeaseExpiresAt: CreationOptional<Date | null>;
  declare realtimeLastError: CreationOptional<string | null>;
  declare realtimeCompletedAt: CreationOptional<Date | null>;

  declare pushStatus: CreationOptional<NotificationOutboxStatusValue>;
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

const statuses = Object.values(NotificationOutboxStatus);

NotificationOutbox.init(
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
    parentEventId: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true,
      field: "parent_event_id",
    },
    audience: {
      type: DataTypes.ENUM(...Object.values(NotificationOutboxAudience)),
      allowNull: false,
    },
    tenantId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "tenant_id",
    },
    mealSessionId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      field: "meal_session_id",
    },
    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      field: "user_id",
    },
    createdBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      field: "created_by",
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
    dataUpdatedResource: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "data_updated_resource",
    },
    dataUpdatedAction: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "data_updated_action",
    },
    fanoutCursorMembershipId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      field: "fanout_cursor_membership_id",
    },
    fanoutStatus: {
      type: DataTypes.ENUM(...statuses),
      allowNull: false,
      defaultValue: NotificationOutboxStatus.COMPLETED,
      field: "fanout_status",
    },
    fanoutAttempts: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "fanout_attempts",
    },
    fanoutAvailableAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "fanout_available_at",
    },
    fanoutLockedBy: {
      type: DataTypes.STRING(128),
      allowNull: true,
      field: "fanout_locked_by",
    },
    fanoutLockedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "fanout_locked_at",
    },
    fanoutLeaseExpiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "fanout_lease_expires_at",
    },
    fanoutLastError: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "fanout_last_error",
    },
    fanoutCompletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "fanout_completed_at",
    },
    persistenceStatus: {
      type: DataTypes.ENUM(...statuses),
      allowNull: false,
      defaultValue: NotificationOutboxStatus.PENDING,
      field: "persistence_status",
    },
    persistenceAttempts: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "persistence_attempts",
    },
    persistenceAvailableAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "persistence_available_at",
    },
    persistenceLockedBy: {
      type: DataTypes.STRING(128),
      allowNull: true,
      field: "persistence_locked_by",
    },
    persistenceLockedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "persistence_locked_at",
    },
    persistenceLeaseExpiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "persistence_lease_expires_at",
    },
    notificationId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      field: "notification_id",
    },
    persistenceLastError: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "persistence_last_error",
    },
    persistenceCompletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "persistence_completed_at",
    },
    realtimeStatus: {
      type: DataTypes.ENUM(...statuses),
      allowNull: false,
      defaultValue: NotificationOutboxStatus.PENDING,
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
      type: DataTypes.ENUM(...statuses),
      allowNull: false,
      defaultValue: NotificationOutboxStatus.PENDING,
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
    modelName: "NotificationOutbox",
    tableName: "notification_outbox",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        name: "notification_outbox_event_key_unique",
        unique: true,
        fields: ["event_key"],
      },
      {
        name: "notification_outbox_parent_recipient_unique",
        unique: true,
        fields: ["parent_event_id", "user_id"],
      },
      {
        name: "notification_outbox_fanout_claim_idx",
        fields: [
          "audience",
          "fanout_status",
          "fanout_available_at",
          "fanout_lease_expires_at",
          "tenant_id",
          "id",
        ],
      },
      {
        name: "notification_outbox_persistence_claim_idx",
        fields: [
          "persistence_status",
          "persistence_available_at",
          "persistence_lease_expires_at",
          "tenant_id",
          "id",
        ],
      },
      {
        name: "notification_outbox_realtime_claim_idx",
        fields: [
          "realtime_status",
          "realtime_available_at",
          "realtime_lease_expires_at",
          "tenant_id",
          "id",
        ],
      },
      {
        name: "notification_outbox_push_claim_idx",
        fields: [
          "push_status",
          "push_available_at",
          "push_lease_expires_at",
          "tenant_id",
          "id",
        ],
      },
      {
        name: "notification_outbox_parent_idx",
        fields: ["parent_event_id"],
      },
    ],
  },
);
