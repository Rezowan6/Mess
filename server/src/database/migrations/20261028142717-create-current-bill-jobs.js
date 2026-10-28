import { DataTypes } from "sequelize";

export default {
  async up(queryInterface) {
    await queryInterface.createTable("current_bill_jobs", {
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

      created_by: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },

      user_ids: {
        type: DataTypes.JSON,
        allowNull: false,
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

      payment_method: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      bill_status: {
        type: DataTypes.ENUM("pending", "partially_paid", "paid"),
        allowNull: false,
      },

      total_count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },

      next_index: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },

      created_count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },

      skipped_count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },

      job_status: {
        type: DataTypes.ENUM("pending", "processing", "completed", "failed"),
        allowNull: false,
        defaultValue: "pending",
      },

      locked_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },

      last_error: {
        type: DataTypes.TEXT,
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
      "current_bill_jobs",
      ["job_status", "locked_at"],
      { name: "current_bill_jobs_status_lock_index" },
    );

    await queryInterface.addIndex(
      "current_bill_jobs",
      ["tenant_id", "created_at"],
      { name: "current_bill_jobs_tenant_created_index" },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("current_bill_jobs");
  },
};
