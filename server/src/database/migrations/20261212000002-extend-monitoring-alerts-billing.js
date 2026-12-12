export async function up(queryInterface, Sequelize) {
  await queryInterface.sequelize.query(
    "ALTER TABLE system_monitoring_alerts MODIFY COLUMN alert_type ENUM('worker_offline', 'worker_heartbeat_stale', 'stuck_job', 'queue_backlog_high', 'repeated_job_failure', 'payment_pending_stuck', 'payment_processing_stuck', 'gateway_verification_failed', 'gateway_callback_processing_failed', 'payment_subscription_mismatch', 'subscription_activation_failed', 'subscription_expiry_not_processed', 'module_entitlement_mismatch', 'payment_transaction_mismatch') NOT NULL;",
  );
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.sequelize.query(
    "ALTER TABLE system_monitoring_alerts MODIFY COLUMN alert_type ENUM('worker_offline', 'worker_heartbeat_stale', 'stuck_job', 'queue_backlog_high', 'repeated_job_failure') NOT NULL;",
  );
}
