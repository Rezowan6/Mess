export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable("payment_gateway_events", {
    id: {
      type: Sequelize.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    gateway: { type: Sequelize.STRING(32), allowNull: false },
    payment_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
    tenant_id: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
    gateway_payment_id: { type: Sequelize.STRING(128), allowNull: false },
    transaction_id: { type: Sequelize.STRING(128), allowNull: true },
    event_type: { type: Sequelize.STRING(64), allowNull: false },
    event_fingerprint: {
      type: Sequelize.STRING(128),
      allowNull: false,
      unique: true,
    },
    status: {
      type: Sequelize.ENUM("RECEIVED", "PROCESSING", "PROCESSED", "FAILED"),
      allowNull: false,
      defaultValue: "RECEIVED",
    },
    attempts: {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
    last_error: { type: Sequelize.TEXT, allowNull: true },
    safe_response_summary: { type: Sequelize.JSON, allowNull: true },
    processed_at: { type: Sequelize.DATE, allowNull: true },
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
}

export async function down(queryInterface) {
  await queryInterface.dropTable("payment_gateway_events");
}
