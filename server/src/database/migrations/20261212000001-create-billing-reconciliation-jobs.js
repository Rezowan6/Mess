export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable("billing_reconciliation_jobs", {
    id: {
      type: Sequelize.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    tenant_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
    payment_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
    subscription_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
    gateway_event_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
    operation_type: {
      type: Sequelize.ENUM(
        "PROCESS_GATEWAY_EVENT",
        "VERIFY_GATEWAY_PAYMENT",
        "ACTIVATE_VERIFIED_SUBSCRIPTION",
        "RECONCILE_TRANSACTION",
        "RECHECK_MODULE_ACCESS",
      ),
      allowNull: false,
    },
    status: {
      type: Sequelize.ENUM(
        "PENDING",
        "PROCESSING",
        "COMPLETED",
        "FAILED",
        "RETRYING",
        "CANCELLED",
      ),
      allowNull: false,
      defaultValue: "PENDING",
    },
    attempts: {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    max_attempts: {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 5,
    },
    available_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.NOW,
    },
    locked_by: { type: Sequelize.STRING(64), allowNull: true },
    locked_at: { type: Sequelize.DATE, allowNull: true },
    lease_expires_at: { type: Sequelize.DATE, allowNull: true },
    last_heartbeat_at: { type: Sequelize.DATE, allowNull: true },
    last_error: { type: Sequelize.TEXT, allowNull: true },
    result_summary: { type: Sequelize.TEXT, allowNull: true },
    requested_by: { type: Sequelize.STRING(64), allowNull: false },
    request_reason: { type: Sequelize.STRING(255), allowNull: false },
    idempotency_key: {
      type: Sequelize.STRING(128),
      allowNull: false,
      unique: true,
    },
    created_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.NOW,
    },
    updated_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.NOW,
    },
  });
  await queryInterface.addIndex("billing_reconciliation_jobs", [
    "status",
    "available_at",
  ]);
}

export async function down(queryInterface) {
  await queryInterface.dropTable("billing_reconciliation_jobs");
}
