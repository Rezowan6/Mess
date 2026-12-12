import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import sequelize from "@/configs/db.js";
import {
  GatewayEventStatus,
  GatewayEventStatusType,
} from "./paymentGatewayEvent.interface.js";

export const GATEWAY_EVENT_STATUSES = Object.values(GatewayEventStatus);

export class PaymentGatewayEvent extends Model<
  InferAttributes<PaymentGatewayEvent>,
  InferCreationAttributes<PaymentGatewayEvent>
> {
  declare id: CreationOptional<number>;
  declare gateway: string;
  declare paymentId: number;
  declare tenantId: number;
  declare gatewayPaymentId: string;
  declare transactionId: string | null;
  declare eventType: string;
  declare eventFingerprint: string;
  declare status: GatewayEventStatusType;
  declare attempts: number;
  declare lastError: string | null;
  declare safeResponseSummary: Record<string, unknown> | null;
  declare processedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

PaymentGatewayEvent.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    gateway: { type: DataTypes.STRING(32), allowNull: false },
    paymentId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    tenantId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    gatewayPaymentId: { type: DataTypes.STRING(128), allowNull: false },
    transactionId: { type: DataTypes.STRING(128), allowNull: true },
    eventType: { type: DataTypes.STRING(64), allowNull: false },
    eventFingerprint: {
      type: DataTypes.STRING(128),
      allowNull: false,
      unique: true,
    },
    status: {
      type: DataTypes.ENUM(...GATEWAY_EVENT_STATUSES),
      allowNull: false,
      defaultValue: GatewayEventStatus.RECEIVED,
    },
    attempts: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    lastError: { type: DataTypes.TEXT, allowNull: true },
    safeResponseSummary: { type: DataTypes.JSON, allowNull: true },
    processedAt: { type: DataTypes.DATE, allowNull: true },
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
    modelName: "PaymentGatewayEvent",
    tableName: "payment_gateway_events",
    timestamps: true,
    underscored: true,
  },
);
