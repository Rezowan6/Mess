"use strict";

import { DataTypes } from "sequelize";

/** @type {import("sequelize-cli").Migration} */
export default {
  async up(queryInterface) {
    await queryInterface.changeColumn("users", "status", {
      type: DataTypes.ENUM("active", "inactive", "blocked", "pending"),
      allowNull: false,
      defaultValue: "active",
    });
  },

  async down(queryInterface) {
    await queryInterface.changeColumn("users", "status", {
      type: DataTypes.ENUM("active", "inactive", "blocked", "pending"),
      allowNull: false,
      defaultValue: "pending",
    });
  },
};
