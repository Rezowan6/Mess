"use strict";
const A = [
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
  "NOTIFICATION_RETRY_REQUESTED",
];
const E = [
  "SETTLEMENT",
  "PAYMENT_METHOD",
  "MODULE_ACCESS_CONFIG",
  "NOTIFICATION_OUTBOX",
];
const list = (x) => x.map((v) => `'${v}'`).join(",");
export default {
  async up(q) {
    await q.sequelize.query(
      `ALTER TABLE audit_logs MODIFY COLUMN action ENUM(${list(A)}) NOT NULL`,
    );
    await q.sequelize.query(
      `ALTER TABLE audit_logs MODIFY COLUMN entity_type ENUM(${list(E)}) NOT NULL`,
    );
  },
  async down(q) {
    await q.sequelize.query(
      `ALTER TABLE audit_logs MODIFY COLUMN action ENUM(${list(A.slice(0, -1))}) NOT NULL`,
    );
    await q.sequelize.query(
      `ALTER TABLE audit_logs MODIFY COLUMN entity_type ENUM('SETTLEMENT','PAYMENT_METHOD','MODULE_ACCESS_CONFIG') NOT NULL`,
    );
  },
};
