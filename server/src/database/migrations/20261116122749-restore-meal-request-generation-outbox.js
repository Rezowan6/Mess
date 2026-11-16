import { DataTypes } from "sequelize";

export default {
  async up(queryInterface) {
    const tables = await queryInterface.showAllTables();
    const tableExists = tables.some(
      (table) =>
        String(
          typeof table === "object" ? table.tableName : table,
        ).toLowerCase() === "meal_request_generation_outbox",
    );
    if (tableExists) {
      const indexes = await queryInterface.showIndex(
        "meal_request_generation_outbox",
      );

      const requiredIndexes = [
        "meal_request_generation_outbox_event_key_unique",
        "meal_request_generation_outbox_status_lock_index",
        "meal_request_generation_outbox_job_index",
      ];

      const existingIndexNames = new Set(indexes.map((index) => index.name));

      const missingIndexes = requiredIndexes.filter(
        (name) => !existingIndexNames.has(name),
      );

      if (missingIndexes.length > 0) {
        throw new Error(
          `meal_request_generation_outbox is missing indexes: ${missingIndexes.join(", ")}`,
        );
      }

      return;
    }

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
      {
        name: "meal_request_generation_outbox_status_lock_index",
      },
    );

    await queryInterface.addIndex(
      "meal_request_generation_outbox",
      ["generation_job_id"],
      {
        name: "meal_request_generation_outbox_job_index",
      },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("meal_request_generation_outbox");
  },
};
