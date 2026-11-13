import { DataTypes } from "sequelize";

export default {
  async up(queryInterface) {
    await queryInterface.addIndex(
      "meal_preferences",
      ["tenant_id", "is_active", "id"],
      { name: "meal_preferences_tenant_active_id_index" },
    );

    await queryInterface.createTable("meal_request_generation_jobs", {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      tenant_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      meal_session_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      target_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM("pending", "processing", "completed", "failed"),
        allowNull: false,
        defaultValue: "pending",
      },
      total_eligible_preferences: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      processed_count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      created_count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      existing_count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      skipped_count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      failed_count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      last_preference_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      attempts: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      available_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      locked_by: {
        type: DataTypes.STRING(128),
        allowNull: true,
      },
      locked_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      lease_expires_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      last_heartbeat_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      last_error: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    });

    await queryInterface.addIndex(
      "meal_request_generation_jobs",
      ["tenant_id", "meal_session_id", "target_date"],
      {
        name: "meal_request_generation_tenant_session_date_unique",
        unique: true,
      },
    );
    await queryInterface.addIndex(
      "meal_request_generation_jobs",
      ["status", "available_at", "lease_expires_at", "id"],
      { name: "meal_request_generation_status_available_lease_index" },
    );

    await queryInterface.createTable("meal_request_generation_outbox", {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      event_key: {
        type: DataTypes.STRING(191),
        allowNull: false,
      },
      generation_job_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      tenant_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      meal_session_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      user_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      target_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM("pending", "processing", "completed", "failed"),
        allowNull: false,
        defaultValue: "pending",
      },
      attempts: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      locked_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      last_error: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    });

    await queryInterface.addIndex(
      "meal_request_generation_outbox",
      ["event_key"],
      {
        name: "meal_request_generation_outbox_event_key_unique",
        unique: true,
      },
    );
    await queryInterface.addIndex(
      "meal_request_generation_outbox",
      ["status", "locked_at", "id"],
      { name: "meal_request_generation_outbox_status_lock_index" },
    );
    await queryInterface.addIndex(
      "meal_request_generation_outbox",
      ["generation_job_id"],
      { name: "meal_request_generation_outbox_job_index" },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("meal_request_generation_outbox");
    await queryInterface.dropTable("meal_request_generation_jobs");
    await queryInterface.removeIndex(
      "meal_preferences",
      "meal_preferences_tenant_active_id_index",
    );
  },
};
