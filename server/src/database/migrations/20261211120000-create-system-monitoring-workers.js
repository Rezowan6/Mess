"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    await queryInterface.createTable("system_monitoring_workers", {
      id: {
        type: DataTypes.CHAR(36),
        allowNull: false,
        primaryKey: true,
      },
      instance_id: {
        type: DataTypes.CHAR(36),
        allowNull: false,
      },
      worker_name: {
        type: DataTypes.STRING(64),
        allowNull: false,
      },
      worker_type: {
        type: DataTypes.ENUM("batch", "outbox", "scheduler", "cleanup", "reconciliation"),
        allowNull: false,
      },
      process_role: {
        type: DataTypes.ENUM("all", "api", "worker"),
        allowNull: false,
      },
      host_name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      process_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM("starting", "online", "stopping", "stopped"),
        allowNull: false,
        defaultValue: "starting",
      },
      last_heartbeat_at: {
        type: DataTypes.DATE(3),
        allowNull: false,
      },
      last_run_started_at: {
        type: DataTypes.DATE(3),
        allowNull: true,
      },
      last_run_finished_at: {
        type: DataTypes.DATE(3),
        allowNull: true,
      },
      last_run_status: {
        type: DataTypes.ENUM("success", "failure"),
        allowNull: true,
      },
      last_error: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      metadata: {
        type: DataTypes.JSON,
        allowNull: true,
      },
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

    await queryInterface.addIndex(
      "system_monitoring_workers",
      ["instance_id", "worker_name"],
      {
        name: "system_monitoring_workers_instance_worker_unique",
        unique: true,
      },
    );
    await queryInterface.addIndex(
      "system_monitoring_workers",
      ["worker_name", "status"],
      { name: "system_monitoring_workers_name_status_idx" },
    );
    await queryInterface.addIndex(
      "system_monitoring_workers",
      ["last_heartbeat_at"],
      { name: "system_monitoring_workers_heartbeat_idx" },
    );
    await queryInterface.addIndex(
      "system_monitoring_workers",
      ["status", "last_heartbeat_at"],
      { name: "system_monitoring_workers_status_heartbeat_idx" },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("system_monitoring_workers");
  },
};
