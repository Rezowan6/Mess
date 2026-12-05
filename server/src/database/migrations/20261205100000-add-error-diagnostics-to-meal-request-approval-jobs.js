"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    const tables = [
      "meal_request_approval_jobs",
      "meal_request_approval_job_items",
    ];

    for (const table of tables) {
      await queryInterface.addColumn(table, "error_category", {
        type: DataTypes.STRING(32),
        allowNull: true,
      });

      await queryInterface.addColumn(table, "error_code", {
        type: DataTypes.STRING(64),
        allowNull: true,
      });

      await queryInterface.addColumn(table, "diagnostic_ref", {
        type: DataTypes.STRING(36),
        allowNull: true,
      });
    }
  },

  async down(queryInterface) {
    const tables = [
      "meal_request_approval_job_items",
      "meal_request_approval_jobs",
    ];

    for (const table of tables) {
      await queryInterface.removeColumn(table, "diagnostic_ref");
      await queryInterface.removeColumn(table, "error_code");
      await queryInterface.removeColumn(table, "error_category");
    }
  },
};
