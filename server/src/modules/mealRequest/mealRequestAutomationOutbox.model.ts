import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";

export const MealRequestAutomationOutboxStatus = {
  PENDING: "pending",
  PROCESSING: "processing",
  NOTIFICATION_CREATED: "notification_created",
  COMPLETED: "completed",
  FAILED: "failed",
} as const;

export type MealRequestAutomationOutboxStatus =
  (typeof MealRequestAutomationOutboxStatus)[keyof typeof MealRequestAutomationOutboxStatus];

export class MealRequestAutomationOutbox extends Model<
  InferAttributes<MealRequestAutomationOutbox>,
  InferCreationAttributes<MealRequestAutomationOutbox>
> {
  declare id: CreationOptional<number>;
  declare eventKey: string;
  declare generationJobId: number;
  declare mealRequestId: number;
  declare tenantId: number;
  declare mealSessionId: number;
  declare userId: number;
  declare targetDate: string;
  declare status: CreationOptional<MealRequestAutomationOutboxStatus>;
  declare attempts: CreationOptional<number>;
  declare availableAt: CreationOptional<Date>;
  declare lockedBy: CreationOptional<string | null>;
  declare lockedAt: CreationOptional<Date | null>;
  declare leaseExpiresAt: CreationOptional<Date | null>;
  declare notificationId: CreationOptional<number | null>;
  declare lastError: CreationOptional<string | null>;
  declare completedAt: CreationOptional<Date | null>;

  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

MealRequestAutomationOutbox.init(
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    eventKey: {
      type: DataTypes.STRING(191),
      allowNull: false,
      field: "event_key",
    },
    generationJobId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "generation_job_id",
    },
    mealRequestId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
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
    targetDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: "target_date",
    },
    status: {
      type: DataTypes.ENUM(
        ...Object.values(MealRequestAutomationOutboxStatus),
      ),
      allowNull: false,
      defaultValue: MealRequestAutomationOutboxStatus.PENDING,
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
    modelName: "MealRequestAutomationOutbox",
    tableName: "meal_request_automation_outbox",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        name: "meal_request_automation_outbox_event_key_unique",
        unique: true,
        fields: ["event_key"],
      },
      {
        name: "meal_request_automation_outbox_status_available_lease_index",
        fields: ["status", "available_at", "lease_expires_at", "id"],
      },
    ],
  },
);
