"use strict";
import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    await queryInterface.changeColumn("notifications", "created_by", {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      references: {
        model: "users",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    });
    await queryInterface.addColumn("notifications", "source_event_key", {
      type: DataTypes.STRING(191),
      allowNull: true,
    });
    await queryInterface.addIndex("notifications", ["source_event_key"], {
      name: "notifications_source_event_key_unique",
      unique: true,
    });

    await queryInterface.createTable("meal_request_notification_outbox", {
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
      event_type: {
        type: DataTypes.ENUM("request_created", "request_approved"),
        allowNull: false,
      },
      meal_request_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
      },
      tenant_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: {
          model: "tenants",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      meal_session_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: {
          model: "meal_sessions",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      user_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      actor_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      actor_type: {
        type: DataTypes.ENUM("user", "system"),
        allowNull: false,
      },
      notification_type: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      message: {
        type: DataTypes.TEXT,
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
        references: {
          model: "notifications",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      last_error: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      realtime_status: {
        type: DataTypes.ENUM("pending", "processing", "completed", "failed"),
        allowNull: false,
        defaultValue: "pending",
      },
      realtime_attempts: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      realtime_available_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      realtime_locked_by: {
        type: DataTypes.STRING(128),
        allowNull: true,
      },
      realtime_locked_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      realtime_lease_expires_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      realtime_last_error: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      realtime_completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      push_status: {
        type: DataTypes.ENUM("pending", "processing", "completed", "failed"),
        allowNull: false,
        defaultValue: "pending",
      },
      push_attempts: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      push_available_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      push_locked_by: {
        type: DataTypes.STRING(128),
        allowNull: true,
      },
      push_locked_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      push_lease_expires_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      push_last_error: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      push_completed_at: {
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
      "meal_request_notification_outbox",
      ["event_key"],
      { name: "meal_request_notification_outbox_event_key_unique", unique: true },
    );
    await queryInterface.addIndex(
      "meal_request_notification_outbox",
      ["status", "available_at", "lease_expires_at", "id"],
      { name: "meal_notification_outbox_persist_claim_idx" },
    );
    await queryInterface.addIndex(
      "meal_request_notification_outbox",
      [
        "realtime_status",
        "realtime_available_at",
        "realtime_lease_expires_at",
        "id",
      ],
      { name: "meal_notification_outbox_realtime_claim_idx" },
    );
    await queryInterface.addIndex(
      "meal_request_notification_outbox",
      ["push_status", "push_available_at", "push_lease_expires_at", "id"],
      { name: "meal_notification_outbox_push_claim_idx" },
    );
    await queryInterface.addIndex(
      "meal_request_notification_outbox",
      ["tenant_id", "meal_session_id", "created_at"],
      { name: "meal_notification_outbox_tenant_session_idx" },
    );

    await queryInterface.sequelize.query(`
      UPDATE notifications notification
      INNER JOIN meal_request_automation_outbox legacy
        ON legacy.notification_id = notification.id
      SET notification.source_event_key = legacy.event_key
      WHERE notification.source_event_key IS NULL
    `);

    await queryInterface.sequelize.query(`
      INSERT IGNORE INTO meal_request_notification_outbox (
        event_key,
        event_type,
        meal_request_id,
        tenant_id,
        meal_session_id,
        user_id,
        actor_id,
        actor_type,
        notification_type,
        title,
        message,
        status,
        attempts,
        available_at,
        notification_id,
        last_error,
        completed_at,
        realtime_status,
        realtime_completed_at,
        push_status,
        push_completed_at,
        created_at,
        updated_at
      )
      SELECT
        legacy.event_key,
        'request_approved',
        legacy.meal_request_id,
        legacy.tenant_id,
        legacy.meal_session_id,
        legacy.user_id,
        NULL,
        'system',
        'MEAL_REQUEST_APPROVED',
        'Meal Approved',
        CONCAT(
          'Your meal request for ',
          DATE_FORMAT(legacy.target_date, '%d %b %Y'),
          ' has been approved and your meal entry has been created.'
        ),
        CASE
          WHEN legacy.notification_id IS NOT NULL THEN 'completed'
          WHEN legacy.status = 'failed' THEN 'failed'
          ELSE 'pending'
        END,
        legacy.attempts,
        legacy.available_at,
        legacy.notification_id,
        legacy.last_error,
        CASE
          WHEN legacy.notification_id IS NOT NULL
            THEN COALESCE(legacy.completed_at, legacy.updated_at)
          WHEN legacy.status = 'failed' THEN legacy.completed_at
          ELSE NULL
        END,
        CASE
          WHEN legacy.notification_id IS NOT NULL THEN 'pending'
          WHEN legacy.status = 'failed' THEN 'failed'
          ELSE 'pending'
        END,
        CASE
          WHEN legacy.notification_id IS NULL
            AND legacy.status = 'failed' THEN legacy.completed_at
          ELSE NULL
        END,
        CASE
          WHEN legacy.notification_id IS NOT NULL THEN 'pending'
          WHEN legacy.status = 'failed' THEN 'failed'
          ELSE 'pending'
        END,
        CASE
          WHEN legacy.notification_id IS NULL
            AND legacy.status = 'failed' THEN legacy.completed_at
          ELSE NULL
        END,
        legacy.created_at,
        legacy.updated_at
      FROM meal_request_automation_outbox legacy
    `);
  },

  async down(queryInterface) {
    const [rows] = await queryInterface.sequelize.query(
      "SELECT COUNT(*) AS count FROM notifications WHERE created_by IS NULL",
    );
    if (Number(rows[0]?.count ?? 0) > 0) {
      throw new Error(
        "Cannot restore notifications.created_by to NOT NULL while system notifications exist.",
      );
    }

    await queryInterface.dropTable("meal_request_notification_outbox");
    await queryInterface.removeIndex(
      "notifications",
      "notifications_source_event_key_unique",
    );
    await queryInterface.removeColumn("notifications", "source_event_key");
    await queryInterface.changeColumn("notifications", "created_by", {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: {
        model: "users",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    });
  },
};
