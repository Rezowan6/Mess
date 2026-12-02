import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";

import sequelize from "@/configs/db.js";

export const ModuleAccessMode = {
  FREE: "FREE",
  PAID: "PAID",
} as const;

export type ModuleAccessModeType =
  (typeof ModuleAccessMode)[keyof typeof ModuleAccessMode];

export class ModuleAccessConfig extends Model<
  InferAttributes<
    ModuleAccessConfig,
    {
      omit: "createdAt" | "updatedAt";
    }
  >,
  InferCreationAttributes<ModuleAccessConfig>
> {
  declare id: CreationOptional<number>;
  declare moduleKey: string;
  declare displayName: string;
  declare accessMode: ModuleAccessModeType;
  declare entitlementKey: string | null;
  declare alwaysFree: CreationOptional<boolean>;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

ModuleAccessConfig.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    moduleKey: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      field: "module_key",
    },
    displayName: {
      type: DataTypes.STRING(150),
      allowNull: false,
      field: "display_name",
    },
    accessMode: {
      type: DataTypes.ENUM("FREE", "PAID"),
      allowNull: false,
      defaultValue: ModuleAccessMode.FREE,
      field: "access_mode",
    },
    entitlementKey: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "entitlement_key",
    },
    alwaysFree: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "always_free",
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: "is_active",
    },
  },
  {
    sequelize,
    tableName: "module_access_configs",
    modelName: "ModuleAccessConfig",
    timestamps: true,
    underscored: true,
  },
);
