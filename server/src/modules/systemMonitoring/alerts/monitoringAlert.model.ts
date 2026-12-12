import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";

export const ALERT_TYPES = [
  "worker_offline",
  "worker_heartbeat_stale",
  "stuck_job",
  "queue_backlog_high",
  "repeated_job_failure",
  "payment_pending_stuck",
  "payment_processing_stuck",
  "gateway_verification_failed",
  "gateway_callback_processing_failed",
  "payment_subscription_mismatch",
  "subscription_activation_failed",
  "subscription_expiry_not_processed",
  "module_entitlement_mismatch",
  "payment_transaction_mismatch",
] as const;

export const ALERT_STATES = ["open", "acknowledged", "resolved"] as const;
export type AlertType = (typeof ALERT_TYPES)[number];
export type AlertState = (typeof ALERT_STATES)[number];

export class MonitoringAlert extends Model<
  InferAttributes<MonitoringAlert>,
  InferCreationAttributes<MonitoringAlert>
> {
  declare id: string;
  declare alertKey: string;
  declare alertType: AlertType;
  declare source: CreationOptional<string | null>;
  declare workerName: CreationOptional<string | null>;
  declare state: CreationOptional<AlertState>;
  declare message: string;
  declare openedAt: Date;
  declare lastSeenAt: Date;
  declare acknowledgedAt: CreationOptional<Date | null>;
  declare resolvedAt: CreationOptional<Date | null>;
  declare resolveReason: CreationOptional<string | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

MonitoringAlert.init(
  {
    id: { type: DataTypes.CHAR(36), allowNull: false, primaryKey: true },
    alertKey: {
      type: DataTypes.STRING(191),
      allowNull: false,
      unique: true,
      field: "alert_key",
    },
    alertType: {
      type: DataTypes.ENUM(...ALERT_TYPES),
      allowNull: false,
      field: "alert_type",
    },
    source: { type: DataTypes.STRING(64), allowNull: true },
    workerName: {
      type: DataTypes.STRING(64),
      allowNull: true,
      field: "worker_name",
    },
    state: {
      type: DataTypes.ENUM(...ALERT_STATES),
      allowNull: false,
      defaultValue: "open",
    },
    message: { type: DataTypes.STRING(500), allowNull: false },
    openedAt: { type: DataTypes.DATE(3), allowNull: false, field: "opened_at" },
    lastSeenAt: {
      type: DataTypes.DATE(3),
      allowNull: false,
      field: "last_seen_at",
    },
    acknowledgedAt: {
      type: DataTypes.DATE(3),
      allowNull: true,
      field: "acknowledged_at",
    },
    resolvedAt: {
      type: DataTypes.DATE(3),
      allowNull: true,
      field: "resolved_at",
    },
    resolveReason: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: "resolve_reason",
    },
    createdAt: DataTypes.DATE(3),
    updatedAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: "MonitoringAlert",
    tableName: "system_monitoring_alerts",
    timestamps: true,
    underscored: true,
  },
);
