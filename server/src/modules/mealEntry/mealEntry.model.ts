import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";

export class MealEntry extends Model<
  InferAttributes<
    MealEntry,
    {
      omit: "createdAt" | "updatedAt" | "deletedAt";
    }
  >,
  InferCreationAttributes<MealEntry>
> {
  declare id: CreationOptional<number>;
  declare tenantId: number;
  declare mealSessionId: number;
  declare mealRequestId: number;
  declare userId: number;
  declare date: Date;

  declare breakfast: CreationOptional<number>;
  declare lunch: CreationOptional<number>;
  declare dinner: CreationOptional<number>;
  declare guestMeal: CreationOptional<number>;

  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
  declare readonly deletedAt: CreationOptional<Date | null>;
}

MealEntry.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    tenantId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    mealSessionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    mealRequestId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    date: {
      type: DataTypes.DATE,
      allowNull: false,
    },

    breakfast: {
      type: DataTypes.DECIMAL(10, 1),
    },
    lunch: {
      type: DataTypes.DECIMAL(10, 1),
    },
    dinner: {
      type: DataTypes.DECIMAL(10, 1),
    },
    guestMeal: {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: false,
      defaultValue: 0,
    },
  },

  {
    sequelize,
    modelName: "MealEntry",
    tableName: "meal_entries",
    timestamps: true,
    paranoid: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["tenant_id", "meal_session_id", "user_id", "date"],
      },
      {
        fields: ["tenant_id"],
      },
      {
        fields: ["meal_session_id"],
      },
      {
        fields: ["user_id"],
      },
      {
        fields: ["meal_request_id"],
      },
      {
        name: "meal_entries_tenant_meal_request_unique",
        unique: true,
        fields: ["tenant_id", "meal_request_id"],
      },
      {
        fields: ["tenant_id", "date"],
      },
      {
        name: "meal_entries_tenant_session_date_index",
        fields: ["tenant_id", "meal_session_id", "date"],
      },
    ],
  },
);
