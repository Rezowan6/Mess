import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";

export class MealRequestSchedulerLock extends Model<
  InferAttributes<MealRequestSchedulerLock>,
  InferCreationAttributes<MealRequestSchedulerLock>
> {
  declare lockKey: string;
  declare lockedBy: string | null;
  declare leaseExpiresAt: Date | null;
  declare lastScheduledDate: string | null;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

MealRequestSchedulerLock.init(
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
    lastScheduledDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      field: "last_scheduled_date",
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
    modelName: "MealRequestSchedulerLock",
    tableName: "meal_request_scheduler_locks",
    timestamps: true,
    underscored: true,
  },
);
