"use strict";

/**
 * Add the billing reconciliation worker type to the monitoring worker enum.
 *
 * Keep this as a new migration so databases that already ran the original
 * system-monitoring-workers migration receive the schema change as well.
 */

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface) {
  await queryInterface.sequelize.query(
    "ALTER TABLE `system_monitoring_workers` MODIFY COLUMN `worker_type` ENUM('batch', 'outbox', 'scheduler', 'cleanup', 'reconciliation') NOT NULL;",
  );
}

/** @type {import('sequelize-cli').Migration} */
export async function down(queryInterface) {
  const [rows] = await queryInterface.sequelize.query(
    "SELECT COUNT(*) AS count FROM `system_monitoring_workers` WHERE `worker_type` = 'reconciliation';",
  );

  const reconciliationWorkerCount = Number(rows[0]?.count ?? 0);

  if (reconciliationWorkerCount > 0) {
    throw new Error(
      "Cannot remove the reconciliation worker type while reconciliation worker records still exist.",
    );
  }

  await queryInterface.sequelize.query(
    "ALTER TABLE `system_monitoring_workers` MODIFY COLUMN `worker_type` ENUM('batch', 'outbox', 'scheduler', 'cleanup') NOT NULL;",
  );
}
