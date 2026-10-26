import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";

export class PushSubscription extends Model<
  InferAttributes<
    PushSubscription,
    {
      omit: "createdAt" | "updatedAt";
    }
  >,
  InferCreationAttributes<PushSubscription>
> {
  declare id: CreationOptional<number>;

  declare userId: number;

  declare endpoint: string;
  declare endpointHash: string;

  declare p256dh: string;
  declare auth: string;

  declare expirationTime: CreationOptional<Date | null>;
  declare userAgent: CreationOptional<string | null>;
  declare lastUsedAt: CreationOptional<Date | null>;

  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

PushSubscription.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },

    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    endpoint: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    endpointHash: {
      type: DataTypes.CHAR(64),
      allowNull: false,
      unique: true,
    },

    p256dh: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },

    auth: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },

    expirationTime: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },

    userAgent: {
      type: DataTypes.STRING(512),
      allowNull: true,
      defaultValue: null,
    },

    lastUsedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    },
  },
  {
    sequelize,
    modelName: "PushSubscription",
    tableName: "push_subscriptions",
    timestamps: true,
    underscored: true,

    indexes: [
      {
        unique: true,
        fields: ["endpoint_hash"],
        name: "push_subscriptions_endpoint_hash_unique",
      },
      {
        fields: ["user_id"],
        name: "push_subscriptions_user_id_index",
      },
    ],
  },
);
