"use strict";

import { DataTypes } from "sequelize";

export default {
  async up(queryInterface) {
    await queryInterface.addColumn("payments", "idempotency_key", {
      type: DataTypes.STRING(100),
      allowNull: true,
    });

    await queryInterface.addIndex(
      "payments",
      ["tenant_id", "idempotency_key"],
      {
        unique: true,
        name: "uk_payments_tenant_idempotency_key",
      },
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "payments",
      "uk_payments_tenant_idempotency_key",
    );

    await queryInterface.removeColumn("payments", "idempotency_key");
  },
};
