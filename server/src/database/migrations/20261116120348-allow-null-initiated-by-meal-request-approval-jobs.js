"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    await queryInterface.changeColumn(
      "meal_request_approval_jobs",
      "initiated_by",
      {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
    );
  },

  async down(queryInterface) {
    const [rows] = await queryInterface.sequelize.query(`
      SELECT COUNT(*) AS nullCount
      FROM meal_request_approval_jobs
      WHERE initiated_by IS NULL
    `);

    const nullCount = Number(rows[0]?.nullCount ?? 0);

    if (nullCount > 0) {
      throw new Error(
        `Cannot rollback: ${nullCount} jobs have NULL initiated_by. ` +
          "Assign valid user IDs before rollback.",
      );
    }

    await queryInterface.changeColumn(
      "meal_request_approval_jobs",
      "initiated_by",
      {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
    );
  },
};
