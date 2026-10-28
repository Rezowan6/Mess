import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";

export type CurrentBillOutboxStatus =
  | "pending"
  | "notification_created"
  | "completed"
  | "failed";

export class CurrentBillBulkOutbox extends Model<
  InferAttributes<CurrentBillBulkOutbox>,
  InferCreationAttributes<CurrentBillBulkOutbox>
> {
  declare id: CreationOptional<number>;
  declare eventKey: string;

  declare tenantId: number;
  declare userId: number;
  declare createdBy: number;
  declare notificationId: CreationOptional<number | null>;

  declare month: number;
  declare year: number;
  declare amount: number;

  declare status: CreationOptional<CurrentBillOutboxStatus>;
  declare attempts: CreationOptional<number>;
  declare lockedAt: CreationOptional<Date | null>;
  declare lastError: CreationOptional<string | null>;

  declare notificationCreatedAt: CreationOptional<Date | null>;
  declare completedAt: CreationOptional<Date | null>;

  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

CurrentBillBulkOutbox.init(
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

    tenantId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "tenant_id",
    },

    userId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "user_id",
    },

    createdBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "created_by",
    },

    notificationId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      field: "notification_id",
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

    status: {
      type: DataTypes.ENUM(
        "pending",
        "notification_created",
        "completed",
        "failed",
      ),
      allowNull: false,
      defaultValue: "pending",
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

    notificationCreatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "notification_created_at",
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
    modelName: "CurrentBillBulkOutbox",
    tableName: "current_bill_bulk_outbox",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        name: "current_bill_outbox_status_lock_idx",
        fields: ["status", "locked_at"],
      },
      {
        name: "current_bill_outbox_tenant_user_idx",
        fields: ["tenant_id", "user_id"],
      },
    ],
  },
);
