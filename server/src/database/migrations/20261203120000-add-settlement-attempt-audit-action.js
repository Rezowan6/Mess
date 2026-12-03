"use strict";

const ACTIONS = [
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
  "SETTLEMENT_ATTEMPT_CREATED",
];

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    const list = ACTIONS.map((a) => `'${a}'`).join(", ");
    await queryInterface.sequelize.query(
      `ALTER TABLE audit_logs MODIFY COLUMN action ENUM(${list}) NOT NULL`,
    );
  },

  async down(queryInterface) {
    const withoutAttempt = ACTIONS.filter(
      (a) => a !== "SETTLEMENT_ATTEMPT_CREATED",
    );
    const list = withoutAttempt.map((a) => `'${a}'`).join(", ");
    await queryInterface.sequelize.query(
      `ALTER TABLE audit_logs MODIFY COLUMN action ENUM(${list}) NOT NULL`,
    );
  },
};
