"use strict";
import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    await queryInterface.addColumn(
      "meal_request_generation_jobs",
      "stage",
      {
        type: DataTypes.ENUM("generating", "approving"),
        allowNull: false,
        defaultValue: "generating",
      },
    );
    await queryInterface.addColumn(
      "meal_request_generation_jobs",
      "approved_count",
      {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
    );
    const appTimeZone = process.env.APP_TIMEZONE || "Asia/Dhaka";
    const [timeZoneCheck] = await queryInterface.sequelize.query(
      "SELECT CONVERT_TZ('2000-01-01 00:00:00', '+00:00', :appTimeZone) AS converted_date",
      { replacements: { appTimeZone } },
    );
    if (!timeZoneCheck[0]?.converted_date) {
      throw new Error(
        `MySQL timezone conversion is unavailable for APP_TIMEZONE=${appTimeZone}.`,
      );
    }

    await queryInterface.sequelize.query(
      `
        UPDATE meal_request_generation_jobs automation_job
        SET
          status = 'pending',
          stage = 'approving',
          available_at = NOW(),
          locked_by = NULL,
          locked_at = NULL,
          lease_expires_at = NULL,
          completed_at = NULL,
          last_error = NULL
        WHERE automation_job.status = 'completed'
          AND automation_job.target_date <= DATE(
            CONVERT_TZ(UTC_TIMESTAMP(), '+00:00', :appTimeZone)
          )
          AND EXISTS (
            SELECT 1
            FROM meal_requests request
            WHERE request.tenant_id = automation_job.tenant_id
              AND request.meal_session_id = automation_job.meal_session_id
              AND request.status = 'pending'
              AND request.deleted_at IS NULL
              AND (
                request.calendar_date = automation_job.target_date
                OR DATE(
                  CONVERT_TZ(request.date, '+00:00', :appTimeZone)
                ) = automation_job.target_date
              )
          )
      `,
      { replacements: { appTimeZone } },
    );

    await queryInterface.createTable("meal_request_scheduler_locks", {
      lock_key: {
        type: DataTypes.STRING(64),
        primaryKey: true,
        allowNull: false,
      },
      locked_by: {
        type: DataTypes.STRING(128),
        allowNull: true,
      },
      lease_expires_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      last_scheduled_date: {
        type: DataTypes.DATEONLY,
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
    await queryInterface.bulkInsert("meal_request_scheduler_locks", [
      {
        lock_key: "daily-meal-scheduler",
        locked_by: null,
        lease_expires_at: null,
        last_scheduled_date: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);

    await queryInterface.createTable("meal_request_automation_outbox", {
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
        references: {
          model: "meal_request_generation_jobs",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      meal_request_id: {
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
        type: DataTypes.ENUM(
          "pending",
          "processing",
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
      notification_id: {
        type: DataTypes.INTEGER.UNSIGNED,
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
      "meal_request_automation_outbox",
      ["event_key"],
      {
        name: "meal_request_automation_outbox_event_key_unique",
        unique: true,
      },
    );
    await queryInterface.addIndex(
      "meal_request_automation_outbox",
      ["status", "available_at", "lease_expires_at", "id"],
      {
        name: "meal_request_automation_outbox_status_available_lease_index",
      },
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("meal_request_automation_outbox");
    await queryInterface.dropTable("meal_request_scheduler_locks");
    await queryInterface.removeColumn(
      "meal_request_generation_jobs",
      "approved_count",
    );
    await queryInterface.removeColumn(
      "meal_request_generation_jobs",
      "stage",
    );
  },
};
