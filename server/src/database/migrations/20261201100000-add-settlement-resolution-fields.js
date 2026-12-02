"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    // Nullable, so every existing settlement row stays valid and untouched
    await queryInterface.addColumn("settlements", "resolution_type", {
      type: DataTypes.ENUM(
        "VERIFIED_COMPLETED",
        "CANCELLED_NO_PAYMENT",
        "REFUNDED_OR_REVERSED",
      ),
      allowNull: true,
    });

    await queryInterface.addColumn("settlements", "resolution_reference", {
      type: DataTypes.STRING(150),
      allowNull: true,
    });
  },

  // Warning: rolling back drops the recorded resolution evidence
  async down(queryInterface) {
    await queryInterface.removeColumn("settlements", "resolution_reference");
    await queryInterface.removeColumn("settlements", "resolution_type");
  },
};
