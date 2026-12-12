import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "@/configs/db.js";
import {
  ReconciliationJobStatus,
  ReconciliationJobStatusType,
  ReconciliationOperationType,
  ReconciliationOperationTypeType,
} from "./billingReconciliationJob.interface.js";

export const RECONCILIATION_JOB_STATUSES = Object.values(
  ReconciliationJobStatus,
);
export const RECONCILIATION_OPERATION_TYPES = Object.values(
  ReconciliationOperationType,
);

export class BillingReconciliationJob extends Model<
  InferAttributes<BillingReconciliationJob>,
  InferCreationAttributes<BillingReconciliationJob>
> {
  declare id: CreationOptional<number>;
  declare tenantId: number;
  declare paymentId: number | null;
  declare subscriptionId: number | null;
  declare gatewayEventId: number | null;
  declare operationType: ReconciliationOperationTypeType;
  declare status: ReconciliationJobStatusType;
  declare attempts: number;
  declare maxAttempts: number;
  declare availableAt: Date;
  declare lockedBy: string | null;
  declare lockedAt: Date | null;
  declare leaseExpiresAt: Date | null;
  declare lastHeartbeatAt: Date | null;
  declare lastError: string | null;
  declare resultSummary: string | null;
  declare requestedBy: string;
  declare requestReason: string;
  declare idempotencyKey: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

BillingReconciliationJob.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    tenantId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    paymentId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    subscriptionId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    gatewayEventId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    operationType: {
      type: DataTypes.ENUM(...RECONCILIATION_OPERATION_TYPES),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(...RECONCILIATION_JOB_STATUSES),
      allowNull: false,
      defaultValue: ReconciliationJobStatus.PENDING,
    },
    attempts: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    maxAttempts: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 5,
    },
    availableAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    lockedBy: { type: DataTypes.STRING(64), allowNull: true },
    lockedAt: { type: DataTypes.DATE, allowNull: true },
    leaseExpiresAt: { type: DataTypes.DATE, allowNull: true },
    lastHeartbeatAt: { type: DataTypes.DATE, allowNull: true },
    lastError: { type: DataTypes.TEXT, allowNull: true },
    resultSummary: { type: DataTypes.TEXT, allowNull: true },
    requestedBy: { type: DataTypes.STRING(64), allowNull: false },
    requestReason: { type: DataTypes.STRING(255), allowNull: false },
    idempotencyKey: {
      type: DataTypes.STRING(128),
      allowNull: false,
      unique: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: "BillingReconciliationJob",
    tableName: "billing_reconciliation_jobs",
    timestamps: true,
    underscored: true,
    indexes: [
      { fields: ["status", "availableAt"] },
      { unique: true, fields: ["idempotencyKey"] },
    ],
  },
);
