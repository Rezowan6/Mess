"use strict";

import { DataTypes } from "sequelize";

export default {
  async up(queryInterface) {
    const [constraints] = await queryInterface.sequelize.query(`
  SELECT CONSTRAINT_NAME
  FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'audit_logs'
    AND COLUMN_NAME = 'tenant_id'
    AND REFERENCED_TABLE_NAME = 'tenants'
`);

    for (const constraint of constraints) {
      await queryInterface.sequelize.query(
        `ALTER TABLE audit_logs DROP FOREIGN KEY \`${constraint.CONSTRAINT_NAME}\``,
      );
    }

    await queryInterface.changeColumn("audit_logs", "tenant_id", {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    });

    await queryInterface.addConstraint("audit_logs", {
      fields: ["tenant_id"],
      type: "foreign key",
      name: "fk_audit_logs_tenant_id",
      references: {
        table: "tenants",
        field: "id",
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
    const [constraints] = await queryInterface.sequelize.query(`
  SELECT CONSTRAINT_NAME
  FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'audit_logs'
    AND COLUMN_NAME = 'tenant_id'
    AND REFERENCED_TABLE_NAME = 'tenants'
`);

    for (const constraint of constraints) {
      await queryInterface.sequelize.query(
        `ALTER TABLE audit_logs DROP FOREIGN KEY \`${constraint.CONSTRAINT_NAME}\``,
      );
    }

    await queryInterface.changeColumn("audit_logs", "tenant_id", {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    });

    await queryInterface.addConstraint("audit_logs", {
      fields: ["tenant_id"],
      type: "foreign key",
      name: "audit_logs_ibfk_3",
      references: {
        table: "tenants",
        field: "id",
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
