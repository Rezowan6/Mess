import { DataTypes } from "sequelize";

export default {
  async up(queryInterface) {
    await queryInterface.createTable("current_bill_bulk_outbox", {
      id: {
        type: DataTypes.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      event_key: {
        type: DataTypes.STRING(191),
        allowNull: false,
        unique: true,
      },
      tenant_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      user_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      created_by: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      notification_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        field: "notification_id",
      },
      month: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      year: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      amount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM(
          "pending",
          "notification_created",
          "completed",
          "failed",
        ),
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
      notification_created_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    });

    await queryInterface.addIndex(
      "current_bill_bulk_outbox",
      ["status", "locked_at"],
      { name: "current_bill_outbox_status_lock_idx" },
    );

    await queryInterface.addIndex(
      "current_bill_bulk_outbox",
      ["tenant_id", "user_id"],
      { name: "current_bill_outbox_tenant_user_idx" },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("current_bill_bulk_outbox");
  },
};
