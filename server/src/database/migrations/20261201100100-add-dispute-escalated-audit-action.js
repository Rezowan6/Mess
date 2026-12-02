"use strict";

import { DataTypes } from "sequelize";

const existingActions = [
  "SETTLEMENT_CREATED",
  "SETTLEMENT_PAID",
  "SETTLEMENT_CONFIRMED",
  "SETTLEMENT_CANCELLED",
  "SETTLEMENT_DISPUTED",
  "PAYMENT_METHOD_CREATED",
  "PAYMENT_METHOD_UPDATED",
  "PAYMENT_METHOD_DELETED",
  "SETTLEMENT_UPDATED",
  "SETTLEMENT_DISPUTE_RESOLVED",
];

const addedActions = ["SETTLEMENT_DISPUTE_ESCALATED"];

export default {
  async up(queryInterface) {
    await queryInterface.changeColumn("audit_logs", "action", {
      type: DataTypes.ENUM(...existingActions, ...addedActions),
      allowNull: false,
    });
  },

  async down(queryInterface) {
    const [rows] = await queryInterface.sequelize.query(
      "SELECT COUNT(*) AS count FROM audit_logs WHERE action IN (:actions)",
      { replacements: { actions: addedActions } },
    );
    if (Number(rows[0]?.count ?? 0) > 0) {
      throw new Error(
        "Cannot remove the escalation audit action while matching audit records exist.",
      );
    }

    await queryInterface.changeColumn("audit_logs", "action", {
      type: DataTypes.ENUM(...existingActions),
      allowNull: false,
    });
  },
};
