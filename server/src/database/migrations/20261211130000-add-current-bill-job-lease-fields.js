"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    await queryInterface.addColumn("current_bill_jobs", "attempts", {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    });
    await queryInterface.addColumn("current_bill_jobs", "locked_by", {
      type: DataTypes.STRING(128),
      allowNull: true,
    });
    await queryInterface.addColumn("current_bill_jobs", "lease_expires_at", {
      type: DataTypes.DATE(3),
      allowNull: true,
    });
    await queryInterface.addColumn("current_bill_jobs", "last_heartbeat_at", {
      type: DataTypes.DATE(3),
      allowNull: true,
    });
    await queryInterface.addColumn("current_bill_jobs", "started_at", {
      type: DataTypes.DATE(3),
      allowNull: true,
    });
    await queryInterface.addColumn("current_bill_jobs", "completed_at", {
      type: DataTypes.DATE(3),
      allowNull: true,
    });
    await queryInterface.addIndex(
      "current_bill_jobs",
      ["job_status", "lease_expires_at"],
      {
        name: "current_bill_jobs_status_lease_idx",
      },
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "current_bill_jobs",
      "current_bill_jobs_status_lease_idx",
    );
    await queryInterface.removeColumn("current_bill_jobs", "completed_at");
    await queryInterface.removeColumn("current_bill_jobs", "started_at");
    await queryInterface.removeColumn("current_bill_jobs", "last_heartbeat_at");
    await queryInterface.removeColumn("current_bill_jobs", "lease_expires_at");
    await queryInterface.removeColumn("current_bill_jobs", "locked_by");
    await queryInterface.removeColumn("current_bill_jobs", "attempts");
  },
};
