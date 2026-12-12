import sequelize from "@/configs/db.js";
import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from "sequelize";
import {
  LAST_ERROR_MAX_LENGTH,
  LAST_RUN_STATUSES,
  PROCESS_ROLES,
  WORKER_STATUSES,
  WORKER_TYPES,
  type LastRunStatus,
  type ProcessRole,
  type WorkerMetadata,
  type WorkerStatus,
  type WorkerType,
} from "../systemMonitoring.interface.js";

export class SystemMonitoringWorker extends Model<
  InferAttributes<SystemMonitoringWorker>,
  InferCreationAttributes<SystemMonitoringWorker>
> {
  declare id: string;
  declare instanceId: string;
  declare workerName: string;
  declare workerType: WorkerType;
  declare processRole: ProcessRole;
  declare hostName: string;
  declare processId: number;
  declare status: CreationOptional<WorkerStatus>;
  declare lastHeartbeatAt: Date;
  declare lastRunStartedAt: CreationOptional<Date | null>;
  declare lastRunFinishedAt: CreationOptional<Date | null>;
  declare lastRunStatus: CreationOptional<LastRunStatus | null>;
  declare lastError: CreationOptional<string | null>;
  declare metadata: CreationOptional<WorkerMetadata | null>;
  declare readonly createdAt: CreationOptional<Date>;
  declare readonly updatedAt: CreationOptional<Date>;
}

SystemMonitoringWorker.init(
  {
    id: {
      type: DataTypes.CHAR(36),
      allowNull: false,
      primaryKey: true,
    },
    instanceId: {
      type: DataTypes.CHAR(36),
      allowNull: false,
      field: "instance_id",
    },
    workerName: {
      type: DataTypes.STRING(64),
      allowNull: false,
      field: "worker_name",
    },
    workerType: {
      type: DataTypes.ENUM(...WORKER_TYPES),
      allowNull: false,
      field: "worker_type",
    },
    processRole: {
      type: DataTypes.ENUM(...PROCESS_ROLES),
      allowNull: false,
      field: "process_role",
    },
    hostName: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: "host_name",
    },
    processId: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      field: "process_id",
    },
    status: {
      type: DataTypes.ENUM(...WORKER_STATUSES),
      allowNull: false,
      defaultValue: "starting",
    },
    lastHeartbeatAt: {
      type: DataTypes.DATE(3),
      allowNull: false,
      field: "last_heartbeat_at",
    },
    lastRunStartedAt: {
      type: DataTypes.DATE(3),
      allowNull: true,
      field: "last_run_started_at",
    },
    lastRunFinishedAt: {
      type: DataTypes.DATE(3),
      allowNull: true,
      field: "last_run_finished_at",
    },
    lastRunStatus: {
      type: DataTypes.ENUM(...LAST_RUN_STATUSES),
      allowNull: true,
      field: "last_run_status",
    },
    lastError: {
      type: DataTypes.STRING(LAST_ERROR_MAX_LENGTH),
      allowNull: true,
      field: "last_error",
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    createdAt: DataTypes.DATE(3),
    updatedAt: DataTypes.DATE(3),
  },
  {
    sequelize,
    modelName: "SystemMonitoringWorker",
    tableName: "system_monitoring_workers",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        name: "system_monitoring_workers_instance_worker_unique",
        unique: true,
        fields: ["instance_id", "worker_name"],
      },
      {
        name: "system_monitoring_workers_name_status_idx",
        fields: ["worker_name", "status"],
      },
      {
        name: "system_monitoring_workers_heartbeat_idx",
        fields: ["last_heartbeat_at"],
      },
      {
        name: "system_monitoring_workers_status_heartbeat_idx",
        fields: ["status", "last_heartbeat_at"],
      },
    ],
  },
);
