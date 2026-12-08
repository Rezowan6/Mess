"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    // Add trx_id column (required for bkash/nagad/rocket, null for cash)
    await queryInterface.addColumn("deposits", "trx_id", {
      type: DataTypes.STRING(100),
      allowNull: true,
      after: "payment_method",
    });

    // Remove 'bank' from the payment_method enum if DB uses ENUM.
    // MySQL: changeColumn recreates the enum with the allowed values only.
    // On MariaDB this works the same. If the column is plain VARCHAR the
    // value list is ignored, but the app-level validation already rejects it.
    await queryInterface.changeColumn("deposits", "payment_method", {
      type: DataTypes.ENUM("cash", "bkash", "nagad", "rocket"),
      allowNull: false,
    });
  },

  async down(queryInterface) {
    // Restore 'bank' before dropping the column, so existing rows are not lost.
    await queryInterface.changeColumn("deposits", "payment_method", {
      type: DataTypes.ENUM("cash", "bkash", "nagad", "rocket", "bank"),
      allowNull: false,
    });

    await queryInterface.removeColumn("deposits", "trx_id");
  },
};
