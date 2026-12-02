"use strict";

import { DataTypes } from "sequelize";

export default {
  async up(queryInterface) {
    await queryInterface.changeColumn("audit_logs", "tenant_id", {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: "tenants",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });

    await queryInterface.changeColumn("audit_logs", "action", {
      type: DataTypes.ENUM(
        "SETTLEMENT_CREATED",
        "SETTLEMENT_PAID",
        "SETTLEMENT_CONFIRMED",
        "SETTLEMENT_CANCELLED",
        "SETTLEMENT_DISPUTED",
        "SETTLEMENT_UPDATED",
        "SETTLEMENT_DISPUTE_RESOLVED",
        "SETTLEMENT_DISPUTE_ESCALATED",
        "PAYMENT_METHOD_CREATED",
        "PAYMENT_METHOD_UPDATED",
        "PAYMENT_METHOD_DELETED",
        "MODULE_ACCESS_MODE_UPDATED",
      ),
      allowNull: false,
    });

    await queryInterface.changeColumn("audit_logs", "entity_type", {
      type: DataTypes.ENUM(
        "SETTLEMENT",
        "PAYMENT_METHOD",
        "MODULE_ACCESS_CONFIG",
      ),
      allowNull: false,
    });
  },

  async down(queryInterface) {
    await queryInterface.changeColumn("audit_logs", "tenant_id", {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: {
        model: "tenants",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });

    await queryInterface.changeColumn("audit_logs", "action", {
      type: DataTypes.ENUM(
        "SETTLEMENT_CREATED",
        "SETTLEMENT_PAID",
        "SETTLEMENT_CONFIRMED",
        "SETTLEMENT_CANCELLED",
        "SETTLEMENT_DISPUTED",
        "SETTLEMENT_UPDATED",
        "SETTLEMENT_DISPUTE_RESOLVED",
        "SETTLEMENT_DISPUTE_ESCALATED",
        "PAYMENT_METHOD_CREATED",
        "PAYMENT_METHOD_UPDATED",
        "PAYMENT_METHOD_DELETED",
      ),
      allowNull: false,
    });

    await queryInterface.changeColumn("audit_logs", "entity_type", {
      type: DataTypes.ENUM("SETTLEMENT", "PAYMENT_METHOD"),
      allowNull: false,
    });
  },
};
