import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import {
  MealRequestApprovalJobItemResult,
  MealRequestApprovalJobItemStatus,
} from "./mealRequestApprovalJob.interface.js";

export class MealRequestApprovalJobItem extends Model<
  InferAttributes<MealRequestApprovalJobItem>,
  InferCreationAttributes<MealRequestApprovalJobItem>
> {
  declare id: CreationOptional<number>;
  declare jobId: number;
  declare mealRequestId: number;
  declare status: CreationOptional<MealRequestApprovalJobItemStatus>;
  declare result: CreationOptional<MealRequestApprovalJobItemResult | null>;
  declare attemptCount: CreationOptional<number>;
  declare availableAt: CreationOptional<Date>;
  declare lockedBy: CreationOptional<string | null>;
  declare lockToken: CreationOptional<string | null>;
  declare lockedAt: CreationOptional<Date | null>;
  declare leaseExpiresAt: CreationOptional<Date | null>;
  declare lastError: CreationOptional<string | null>;

  declare errorCategory: CreationOptional<string | null>;
  declare errorCode: CreationOptional<string | null>;
  declare diagnosticRef: CreationOptional<string | null>;

  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

MealRequestApprovalJobItem.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    jobId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    mealRequestId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(...Object.values(MealRequestApprovalJobItemStatus)),
      allowNull: false,
      defaultValue: MealRequestApprovalJobItemStatus.PENDING,
    },
    result: {
      type: DataTypes.ENUM("approved", "skipped"),
      allowNull: true,
    },
    attemptCount: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    availableAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    lockedBy: {
      type: DataTypes.STRING(128),
      allowNull: true,
    },
    lockToken: {
      type: DataTypes.STRING(36),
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
    modelName: "MealRequestApprovalJobItem",
    tableName: "meal_request_approval_job_items",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        name: "meal_request_approval_job_items_job_request_unique",
        unique: true,
        fields: ["job_id", "meal_request_id"],
      },
      {
        name: "meal_request_approval_job_items_claim_index",
        fields: ["job_id", "status", "available_at", "id"],
      },
      {
        name: "meal_request_approval_job_items_lease_index",
        fields: ["job_id", "status", "lease_expires_at", "id"],
      },
    ],
  },
);
