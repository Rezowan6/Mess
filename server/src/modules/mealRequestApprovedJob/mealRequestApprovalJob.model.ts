import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import {
  MealRequestApprovalJobStatus,
  MealRequestApprovalScope,
} from "./mealRequestApprovalJob.interface.js";

export class MealRequestApprovalJob extends Model<
  InferAttributes<MealRequestApprovalJob>,
  InferCreationAttributes<MealRequestApprovalJob>
> {
  declare id: CreationOptional<number>;
  declare tenantId: number;
  declare mealSessionId: number;
  declare initiatedBy: number;
  declare scope: MealRequestApprovalScope;
  declare fromDate: Date | null;
  declare toDate: Date;
  declare idempotencyKey: string;
  declare status: CreationOptional<MealRequestApprovalJobStatus>;

  declare totalCount: CreationOptional<number>;
  declare processedCount: CreationOptional<number>;
  declare approvedCount: CreationOptional<number>;
  declare skippedCount: CreationOptional<number>;
  declare failedCount: CreationOptional<number>;

  declare requestCursorId: CreationOptional<number>;
  declare maxRequestId: CreationOptional<number>;
  declare materializationComplete: CreationOptional<boolean>;
  declare retryRequested: CreationOptional<boolean>;

  declare startedAt: CreationOptional<Date | null>;
  declare completedAt: CreationOptional<Date | null>;
  declare lastHeartbeatAt: CreationOptional<Date | null>;
  declare nextRetryAt: CreationOptional<Date | null>;
  declare lockedBy: CreationOptional<string | null>;
  declare lockedAt: CreationOptional<Date | null>;
  declare leaseExpiresAt: CreationOptional<Date | null>;
  declare retryCount: CreationOptional<number>;
  declare lastError: CreationOptional<string | null>;

  declare errorCategory: CreationOptional<string | null>;
  declare errorCode: CreationOptional<string | null>;
  declare diagnosticRef: CreationOptional<string | null>;

  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

MealRequestApprovalJob.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    tenantId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    mealSessionId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    initiatedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    scope: {
      type: DataTypes.ENUM(...Object.values(MealRequestApprovalScope)),
      allowNull: false,
    },
    fromDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    toDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    idempotencyKey: {
      type: DataTypes.STRING(128),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(...Object.values(MealRequestApprovalJobStatus)),
      allowNull: false,
      defaultValue: MealRequestApprovalJobStatus.PENDING,
    },
    totalCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    processedCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    approvedCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    skippedCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    failedCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    requestCursorId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    maxRequestId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    materializationComplete: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    retryRequested: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastHeartbeatAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    nextRetryAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lockedBy: {
      type: DataTypes.STRING(128),
      allowNull: true,
    },
    lockedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    leaseExpiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    retryCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    lastError: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    errorCategory: {
      type: DataTypes.STRING(32),
      allowNull: true,
    },
    errorCode: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
    diagnosticRef: {
      type: DataTypes.STRING(36),
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: "MealRequestApprovalJob",
    tableName: "meal_request_approval_jobs",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        name: "meal_request_approval_jobs_tenant_session_key_unique",
        unique: true,
        fields: ["tenant_id", "meal_session_id", "idempotency_key"],
      },
      {
        name: "meal_request_approval_jobs_status_retry_created_index",
        fields: ["status", "next_retry_at", "created_at", "id"],
      },
      {
        name: "meal_request_approval_jobs_tenant_session_created_index",
        fields: ["tenant_id", "meal_session_id", "created_at"],
      },
    ],
  },
);
