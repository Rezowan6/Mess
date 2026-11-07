"use strict";

import { DataTypes } from "sequelize";

/** @type {import("sequelize-cli").Migration} */

export default {
  async up(queryInterface) {
    await queryInterface.changeColumn("tenant_memberships", "role", {
      type: DataTypes.ENUM(
        "systemOwner",
        "admin",
        "manager",
        "member",
        "messMalik",
        "khalaBillManager",
        "currentBillManager",
      ),
      allowNull: false,
      defaultValue: "member",
    });
  },

  async down(queryInterface) {
    await queryInterface.changeColumn("tenant_memberships", "role", {
      type: DataTypes.ENUM(
        "systemOwner",
        "admin",
        "manager",
        "member",
        "messMalik",
      ),
      allowNull: false,
      defaultValue: "member",
    });
  },
};
