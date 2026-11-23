import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import {
  MealRequestGenerationJobStage,
  MealRequestGenerationJobStatus,
} from "./mealRequestGenerationJob.interface.js";

export class MealRequestGenerationJob extends Model<
  InferAttributes<MealRequestGenerationJob>,
  InferCreationAttributes<MealRequestGenerationJob>
> {
  declare id: CreationOptional<number>;
  declare tenantId: number;
  declare mealSessionId: number;
  declare targetDate: string;
  declare status: CreationOptional<MealRequestGenerationJobStatus>;
  declare stage: CreationOptional<MealRequestGenerationJobStage>;

  declare totalEligiblePreferences: number;
  declare processedCount: CreationOptional<number>;
  declare createdCount: CreationOptional<number>;
  declare approvedCount: CreationOptional<number>;
  declare existingCount: CreationOptional<number>;
  declare skippedCount: CreationOptional<number>;
  declare failedCount: CreationOptional<number>;
  declare lastPreferenceId: CreationOptional<number>;

  declare attempts: CreationOptional<number>;
  declare availableAt: CreationOptional<Date>;
  declare lockedBy: CreationOptional<string | null>;
  declare lockedAt: CreationOptional<Date | null>;
  declare leaseExpiresAt: CreationOptional<Date | null>;
  declare lastHeartbeatAt: CreationOptional<Date | null>;
  declare lastError: CreationOptional<string | null>;
  declare completedAt: CreationOptional<Date | null>;

  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

MealRequestGenerationJob.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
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
    targetDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      field: "target_date",
    },
    status: {
      type: DataTypes.ENUM(...Object.values(MealRequestGenerationJobStatus)),
      allowNull: false,
      defaultValue: MealRequestGenerationJobStatus.PENDING,
    },
    stage: {
      type: DataTypes.ENUM(...Object.values(MealRequestGenerationJobStage)),
      allowNull: false,
      defaultValue: MealRequestGenerationJobStage.GENERATING,
    },
    totalEligiblePreferences: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "total_eligible_preferences",
    },
    processedCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "processed_count",
    },
    createdCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "created_count",
    },
    approvedCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "approved_count",
    },
    existingCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "existing_count",
    },
    skippedCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "skipped_count",
    },
    failedCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "failed_count",
    },
    lastPreferenceId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "last_preference_id",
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
    lastHeartbeatAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "last_heartbeat_at",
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
    modelName: "MealRequestGenerationJob",
    tableName: "meal_request_generation_jobs",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        name: "meal_request_generation_tenant_session_date_unique",
        unique: true,
        fields: ["tenant_id", "meal_session_id", "target_date"],
      },
      {
        name: "meal_request_generation_status_available_lease_index",
        fields: ["status", "available_at", "lease_expires_at", "id"],
      },
    ],
  },
);
