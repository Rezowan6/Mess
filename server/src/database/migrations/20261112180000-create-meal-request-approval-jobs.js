"use strict";
import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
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

    const [duplicateRequestEntries] = await queryInterface.sequelize.query(
      "SELECT COUNT(*) AS duplicate_groups FROM (SELECT tenant_id, meal_request_id FROM meal_entries GROUP BY tenant_id, meal_request_id HAVING COUNT(*) > 1) AS duplicates",
    );

    if (Number(duplicateRequestEntries[0]?.duplicate_groups ?? 0) > 0) {
      throw new Error(
        "Cannot enforce one meal entry per meal request while duplicate entries exist.",
      );
    }

    const [duplicateCalendarDates] = await queryInterface.sequelize.query(
      "SELECT COUNT(*) AS duplicate_groups FROM (SELECT tenant_id, meal_session_id, user_id, DATE(CONVERT_TZ(`date`, '+00:00', :appTimeZone)) AS request_date FROM meal_requests GROUP BY tenant_id, meal_session_id, user_id, DATE(CONVERT_TZ(`date`, '+00:00', :appTimeZone)) HAVING COUNT(*) > 1) AS duplicates",
      { replacements: { appTimeZone } },
    );
    const duplicateCalendarGroupCount = Number(
      duplicateCalendarDates[0]?.duplicate_groups ?? 0,
    );

    await queryInterface.createTable("meal_request_approval_jobs", {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      tenant_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: "tenants", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      meal_session_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: "meal_sessions", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      initiated_by: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      scope: {
        type: DataTypes.ENUM("today", "eligible", "range"),
        allowNull: false,
      },
      from_date: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      to_date: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      idempotency_key: {
        type: DataTypes.STRING(128),
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM("pending", "processing", "completed", "failed"),
        allowNull: false,
        defaultValue: "pending",
      },
      total_count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      processed_count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      approved_count: {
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
      request_cursor_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      max_request_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      materialization_complete: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      retry_requested: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      started_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      last_heartbeat_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      next_retry_at: {
        type: DataTypes.DATE,
        allowNull: true,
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
      retry_count: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      last_error: {
        type: DataTypes.TEXT,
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
      "meal_request_approval_jobs",
      ["tenant_id", "meal_session_id", "idempotency_key"],
      {
        unique: true,
        name: "meal_request_approval_jobs_tenant_session_key_unique",
      },
    );
    await queryInterface.addIndex(
      "meal_request_approval_jobs",
      ["status", "next_retry_at", "created_at", "id"],
      { name: "meal_request_approval_jobs_status_retry_created_index" },
    );
    await queryInterface.addIndex(
      "meal_request_approval_jobs",
      ["tenant_id", "meal_session_id", "created_at"],
      { name: "meal_request_approval_jobs_tenant_session_created_index" },
    );

    await queryInterface.createTable("meal_request_approval_job_items", {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      job_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: "meal_request_approval_jobs", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      meal_request_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM("pending", "processing", "completed", "failed"),
        allowNull: false,
        defaultValue: "pending",
      },
      result: {
        type: DataTypes.ENUM("approved", "skipped"),
        allowNull: true,
      },
      attempt_count: {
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
      lock_token: {
        type: DataTypes.STRING(36),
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
      last_error: {
        type: DataTypes.TEXT,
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
      "meal_request_approval_job_items",
      ["job_id", "meal_request_id"],
      {
        unique: true,
        name: "meal_request_approval_job_items_job_request_unique",
      },
    );
    await queryInterface.addIndex(
      "meal_request_approval_job_items",
      ["job_id", "status", "available_at", "id"],
      { name: "meal_request_approval_job_items_claim_index" },
    );
    await queryInterface.addIndex(
      "meal_request_approval_job_items",
      ["job_id", "status", "lease_expires_at", "id"],
      { name: "meal_request_approval_job_items_lease_index" },
    );

    await queryInterface.addIndex(
      "meal_requests",
      ["tenant_id", "meal_session_id", "status", "id"],
      { name: "meal_requests_approval_scan_index" },
    );
    await queryInterface.addColumn("meal_requests", "calendar_date", {
      type: DataTypes.DATEONLY,
      allowNull: true,
    });

    const [maxRequestRows] = await queryInterface.sequelize.query(
      "SELECT MAX(id) AS max_id FROM meal_requests",
    );
    const maxRequestId = Number(maxRequestRows[0]?.max_id ?? 0);
    let requestCursorId = 0;

    while (requestCursorId < maxRequestId) {
      const [requestRows] = await queryInterface.sequelize.query(
        "SELECT id FROM meal_requests WHERE id > :requestCursorId AND id <= :maxRequestId ORDER BY id ASC LIMIT 10000",
        { replacements: { requestCursorId, maxRequestId } },
      );

      if (requestRows.length === 0) break;

      const requestIds = requestRows.map((request) => Number(request.id));
      await queryInterface.sequelize.query(
        "UPDATE meal_requests SET calendar_date = DATE(CONVERT_TZ(`date`, '+00:00', :appTimeZone)) WHERE id IN (:requestIds)",
        { replacements: { appTimeZone, requestIds } },
      );
      requestCursorId = requestIds[requestIds.length - 1];
    }

    const [unbackfilledRows] = await queryInterface.sequelize.query(
      "SELECT COUNT(*) AS unbackfilled_count FROM meal_requests WHERE calendar_date IS NULL",
    );

    if (Number(unbackfilledRows[0]?.unbackfilled_count ?? 0) > 0) {
      throw new Error(
        "Could not populate the app-calendar date for every meal request. Pause meal-request writes and rerun the migration.",
      );
    }

    const [quarantinedRows] = await queryInterface.sequelize.query(
      "UPDATE meal_requests AS request_to_quarantine JOIN (SELECT tenant_id, meal_session_id, user_id, DATE(CONVERT_TZ(`date`, '+00:00', :appTimeZone)) AS request_date, MIN(id) AS retained_request_id FROM meal_requests GROUP BY tenant_id, meal_session_id, user_id, DATE(CONVERT_TZ(`date`, '+00:00', :appTimeZone)) HAVING COUNT(*) > 1) AS duplicate_dates ON duplicate_dates.tenant_id = request_to_quarantine.tenant_id AND duplicate_dates.meal_session_id = request_to_quarantine.meal_session_id AND duplicate_dates.user_id = request_to_quarantine.user_id AND duplicate_dates.request_date = request_to_quarantine.calendar_date SET request_to_quarantine.calendar_date = NULL WHERE request_to_quarantine.id <> duplicate_dates.retained_request_id",
      { replacements: { appTimeZone } },
    );

    if (duplicateCalendarGroupCount > 0) {
      console.warn(
        `Found ${duplicateCalendarGroupCount} existing duplicate meal-request calendar-date groups; kept every request and excluded ${quarantinedRows.affectedRows} legacy rows from the new unique key.`,
      );
    }

    await queryInterface.addIndex(
      "meal_requests",
      [
        "tenant_id",
        "meal_session_id",
        "user_id",
        "calendar_date",
      ],
      {
        unique: true,
        name: "meal_requests_calendar_date_unique",
      },
    );
    await queryInterface.addIndex(
      "meal_entries",
      ["tenant_id", "meal_request_id"],
      {
        unique: true,
        name: "meal_entries_tenant_meal_request_unique",
      },
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "meal_entries",
      "meal_entries_tenant_meal_request_unique",
    );
    await queryInterface.removeIndex(
      "meal_requests",
      "meal_requests_calendar_date_unique",
    );
    await queryInterface.removeColumn("meal_requests", "calendar_date");
    await queryInterface.removeIndex(
      "meal_requests",
      "meal_requests_approval_scan_index",
    );
    await queryInterface.dropTable("meal_request_approval_job_items");
    await queryInterface.dropTable("meal_request_approval_jobs");
  },
};
