"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    await queryInterface.createTable("system_monitoring_alerts", {
      id: { type: DataTypes.CHAR(36), allowNull: false, primaryKey: true },
      alert_key: { type: DataTypes.STRING(191), allowNull: false },
      alert_type: {
        type: DataTypes.ENUM(
          "worker_offline",
          "worker_heartbeat_stale",
          "stuck_job",
          "queue_backlog_high",
          "repeated_job_failure",
        ),
        allowNull: false,
      },
      source: { type: DataTypes.STRING(64), allowNull: true },
      worker_name: { type: DataTypes.STRING(64), allowNull: true },
      state: {
        type: DataTypes.ENUM("open", "acknowledged", "resolved"),
        allowNull: false,
        defaultValue: "open",
      },
      message: { type: DataTypes.STRING(500), allowNull: false },
      opened_at: { type: DataTypes.DATE(3), allowNull: false },
      last_seen_at: { type: DataTypes.DATE(3), allowNull: false },
      acknowledged_at: { type: DataTypes.DATE(3), allowNull: true },
      resolved_at: { type: DataTypes.DATE(3), allowNull: true },
      resolve_reason: { type: DataTypes.STRING(255), allowNull: true },
      created_at: {
        type: DataTypes.DATE(3),
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE(3),
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    });
    await queryInterface.addIndex("system_monitoring_alerts", ["alert_key"], {
      name: "system_monitoring_alerts_key_unique",
      unique: true,
    });
    await queryInterface.addIndex(
      "system_monitoring_alerts",
      ["state", "last_seen_at"],
      {
        name: "system_monitoring_alerts_state_seen_idx",
      },
    );
  },
  async down(queryInterface) {
    await queryInterface.dropTable("system_monitoring_alerts");
  },
};
