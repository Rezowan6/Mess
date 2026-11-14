import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";

export class MealRequestRealtimeRelayState extends Model<
  InferAttributes<MealRequestRealtimeRelayState>,
  InferCreationAttributes<MealRequestRealtimeRelayState>
> {
  declare lockKey: string;
  declare lockedBy: string | null;
  declare leaseExpiresAt: Date | null;
  declare generationCursor: number;
  declare approvalCursor: number;
  declare notificationCursor: number;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

MealRequestRealtimeRelayState.init(
  {
    lockKey: {
      type: DataTypes.STRING(64),
      primaryKey: true,
      field: "lock_key",
    },
    lockedBy: {
      type: DataTypes.STRING(128),
      allowNull: true,
      field: "locked_by",
    },
    leaseExpiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "lease_expires_at",
    },
    generationCursor: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "generation_cursor",
    },
    approvalCursor: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "approval_cursor",
    },
    notificationCursor: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
      field: "notification_cursor",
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
    modelName: "MealRequestRealtimeRelayState",
    tableName: "meal_request_realtime_relay_states",
    timestamps: true,
    underscored: true,
  },
);
