import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";

export const MealRequestGenerationOutboxStatus = {
  PENDING: "pending",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
} as const;

export type MealRequestGenerationOutboxStatus =
  (typeof MealRequestGenerationOutboxStatus)[keyof typeof MealRequestGenerationOutboxStatus];

export class MealRequestGenerationOutbox extends Model<
  InferAttributes<MealRequestGenerationOutbox>,
  InferCreationAttributes<MealRequestGenerationOutbox>
> {
  declare id: CreationOptional<number>;
  declare eventKey: string;
  declare generationJobId: number;
  declare tenantId: number;
  declare mealSessionId: number;
  declare userId: number;
  declare targetDate: string;
  declare status: CreationOptional<MealRequestGenerationOutboxStatus>;
  declare attempts: CreationOptional<number>;
  declare lockedAt: CreationOptional<Date | null>;
  declare lastError: CreationOptional<string | null>;
  declare completedAt: CreationOptional<Date | null>;

  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

MealRequestGenerationOutbox.init(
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
      type: DataTypes.ENUM(...Object.values(MealRequestGenerationOutboxStatus)),
      allowNull: false,
      defaultValue: MealRequestGenerationOutboxStatus.PENDING,
    },
    attempts: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    lockedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "locked_at",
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
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "updated_at",
    },
  },
  {
    sequelize,
    modelName: "MealRequestGenerationOutbox",
    tableName: "meal_request_generation_outbox",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        name: "meal_request_generation_outbox_event_key_unique",
        unique: true,
        fields: ["event_key"],
      },
      {
        name: "meal_request_generation_outbox_status_lock_index",
        fields: ["status", "locked_at", "id"],
      },
      {
        name: "meal_request_generation_outbox_job_index",
        fields: ["generation_job_id"],
      },
    ],
  },
);
