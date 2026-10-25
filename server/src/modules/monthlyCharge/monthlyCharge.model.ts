import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";

export class MonthlyCharge extends Model<
  InferAttributes<MonthlyCharge>,
  InferCreationAttributes<MonthlyCharge>
> {
  declare id: CreationOptional<number>;
  declare tenantId: number;
  declare code: string;
  declare name: string;
  declare amount: number;
  declare description: CreationOptional<string | null>;
  declare isActive: CreationOptional<boolean>;
  declare createdBy: CreationOptional<number | null>;
  declare updatedBy: CreationOptional<number | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

MonthlyCharge.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    tenantId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "tenant_id",
    },
    code: {
      type: DataTypes.STRING(60),
      allowNull: false,
      validate: {
        is: /^[a-z][a-z0-9_]*$/,
        len: [2, 60],
      },
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: { len: [2, 100] },
    },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      validate: { min: 0 },
    },
    description: {
      type: DataTypes.STRING(500),
      allowNull: true,
      defaultValue: null,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: "is_active",
    },
    createdBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      field: "created_by",
    },
    updatedBy: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      field: "updated_by",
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
    modelName: "MonthlyCharge",
    tableName: "monthly_charges",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        name: "monthly_charges_tenant_code_unique",
        fields: ["tenant_id", "code"],
      },
      {
        name: "monthly_charges_tenant_active_index",
        fields: ["tenant_id", "is_active"],
      },
    ],
  },
);
