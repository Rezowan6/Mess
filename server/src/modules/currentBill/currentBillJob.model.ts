import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";

import type {
  CurrentBillBulkJobStatus,
  CurrentBillStatus,
} from "./currentBill.interface.js";

import type { DepositPaymentMethodType } from "../deposit/deposit.interface.js";

export class CurrentBillJob extends Model<
  InferAttributes<CurrentBillJob>,
  InferCreationAttributes<CurrentBillJob>
> {
  declare id: CreationOptional<number>;
  declare tenantId: number;
  declare createdBy: number;

  declare userIds: number[];
  declare month: number;
  declare year: number;
  declare amount: number;
  declare paymentMethod: DepositPaymentMethodType;
  declare billStatus: CurrentBillStatus;

  declare totalCount: number;
  declare nextIndex: CreationOptional<number>;
  declare createdCount: CreationOptional<number>;
  declare skippedCount: CreationOptional<number>;

  declare jobStatus: CreationOptional<CurrentBillBulkJobStatus>;
  declare lockedAt: CreationOptional<Date | null>;
  declare lastError: CreationOptional<string | null>;

  declare attempts: CreationOptional<number>;
  declare lockedBy: CreationOptional<string | null>;
  declare leaseExpiresAt: CreationOptional<Date | null>;
  declare lastHeartbeatAt: CreationOptional<Date | null>;
  declare startedAt: CreationOptional<Date | null>;
  declare completedAt: CreationOptional<Date | null>;

  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

CurrentBillJob.init(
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

    createdBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "created_by",
    },

    userIds: {
      type: DataTypes.JSON,
      allowNull: false,
      field: "user_ids",
    },

    month: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    year: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },

    paymentMethod: {
      type: DataTypes.STRING,
      allowNull: false,
      field: "payment_method",
    },

    billStatus: {
      type: DataTypes.ENUM("pending", "partially_paid", "paid"),
      allowNull: false,
      field: "bill_status",
    },

    totalCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "total_count",
    },

    nextIndex: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "next_index",
    },

    createdCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "created_count",
    },

    skippedCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "skipped_count",
    },

    jobStatus: {
      type: DataTypes.ENUM("pending", "processing", "completed", "failed"),
      allowNull: false,
      defaultValue: "pending",
      field: "job_status",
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

    attempts: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    lockedBy: {
      type: DataTypes.STRING(128),
      allowNull: true,
      field: "locked_by",
    },
    leaseExpiresAt: {
      type: DataTypes.DATE(3),
      allowNull: true,
      field: "lease_expires_at",
    },
    lastHeartbeatAt: {
      type: DataTypes.DATE(3),
      allowNull: true,
      field: "last_heartbeat_at",
    },
    startedAt: {
      type: DataTypes.DATE(3),
      allowNull: true,
      field: "started_at",
    },
    completedAt: {
      type: DataTypes.DATE(3),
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
    modelName: "CurrentBillJob",
    tableName: "current_bill_jobs",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        name: "current_bill_jobs_status_lock_index",
        fields: ["job_status", "locked_at"],
      },
      {
        name: "current_bill_jobs_tenant_created_index",
        fields: ["tenant_id", "created_at"],
      },
    ],
  },
);
