"use strict";

import { DataTypes } from "sequelize";

const ACTIONS = [
  "MARKED_PAID",
  "CONFIRMED_RECEIVED",
  "ADMIN_APPROVED",
  "REJECTED",
  "DISPUTED",
];

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    await queryInterface.changeColumn("settlement_confirmations", "action", {
      type: DataTypes.ENUM(...ACTIONS),
      allowNull: false,
    });
  },

  async down(queryInterface) {
    await queryInterface.changeColumn("settlement_confirmations", "action", {
      type: DataTypes.ENUM(
        "MARKED_PAID",
        "CONFIRMED_RECEIVED",
        "REJECTED",
        "DISPUTED",
      ),
      allowNull: false,
    });
  },
};
