"use strict";

import { DataTypes } from "sequelize";

export default {
  async up(queryInterface) {
    await queryInterface.addColumn(
      "subscriptions",
      "replaces_subscription_id",
      {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        references: {
          model: "subscriptions",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
    );

    await queryInterface.addColumn("subscriptions", "change_type", {
      type: DataTypes.ENUM("INITIAL", "RENEWAL", "UPGRADE", "DOWNGRADE"),
      allowNull: false,
      defaultValue: "INITIAL",
    });

    await queryInterface.addColumn("subscriptions", "cancelled_at", {
      type: DataTypes.DATE,
      allowNull: true,
    });

    await queryInterface.addColumn("subscriptions", "cancel_reason", {
      type: DataTypes.STRING(500),
      allowNull: true,
    });

    await queryInterface.addIndex(
      "subscriptions",
      ["tenant_id", "status", "change_type"],
      {
        name: "idx_subscriptions_tenant_status_change_type",
      },
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "subscriptions",
      "idx_subscriptions_tenant_status_change_type",
    );

    await queryInterface.removeColumn("subscriptions", "cancel_reason");

    await queryInterface.removeColumn("subscriptions", "cancelled_at");

    await queryInterface.removeColumn("subscriptions", "change_type");

    await queryInterface.removeColumn(
      "subscriptions",
      "replaces_subscription_id",
    );
  },
};
