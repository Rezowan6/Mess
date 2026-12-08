"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    const statusValues = [
      "pending",
      "processing",
      "completed",
      "failed",
      "skipped",
    ];

    await queryInterface.createTable("notification_outbox", {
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
      parent_event_id: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        references: {
          model: "notification_outbox",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      audience: {
        type: DataTypes.ENUM("user", "active_tenant_members"),
        allowNull: false,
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
        allowNull: true,
        references: {
          model: "meal_sessions",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      user_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      created_by: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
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
      data_updated_resource: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      data_updated_action: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      fanout_cursor_membership_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
      },
      fanout_status: {
        type: DataTypes.ENUM(...statusValues),
        allowNull: false,
        defaultValue: "completed",
      },
      fanout_attempts: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      fanout_available_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      fanout_locked_by: {
        type: DataTypes.STRING(128),
        allowNull: true,
      },
      fanout_locked_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      fanout_lease_expires_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      fanout_last_error: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      fanout_completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      persistence_status: {
        type: DataTypes.ENUM(...statusValues),
        allowNull: false,
        defaultValue: "pending",
      },
      persistence_attempts: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      persistence_available_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      persistence_locked_by: {
        type: DataTypes.STRING(128),
        allowNull: true,
      },
      persistence_locked_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      persistence_lease_expires_at: {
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
      persistence_last_error: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      persistence_completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      realtime_status: {
        type: DataTypes.ENUM(...statusValues),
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
        type: DataTypes.ENUM(...statusValues),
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

    await queryInterface.addIndex("notification_outbox", ["event_key"], {
      name: "notification_outbox_event_key_unique",
      unique: true,
    });
    await queryInterface.addIndex(
      "notification_outbox",
      ["parent_event_id", "user_id"],
      {
        name: "notification_outbox_parent_recipient_unique",
        unique: true,
      },
    );
    await queryInterface.addIndex(
      "notification_outbox",
      [
        "audience",
        "fanout_status",
        "fanout_available_at",
        "fanout_lease_expires_at",
        "tenant_id",
        "id",
      ],
      { name: "notification_outbox_fanout_claim_idx" },
    );
    await queryInterface.addIndex(
      "notification_outbox",
      [
        "persistence_status",
        "persistence_available_at",
        "persistence_lease_expires_at",
        "tenant_id",
        "id",
      ],
      { name: "notification_outbox_persistence_claim_idx" },
    );
    await queryInterface.addIndex(
      "notification_outbox",
      [
        "realtime_status",
        "realtime_available_at",
        "realtime_lease_expires_at",
        "tenant_id",
        "id",
      ],
      { name: "notification_outbox_realtime_claim_idx" },
    );
    await queryInterface.addIndex(
      "notification_outbox",
      [
        "push_status",
        "push_available_at",
        "push_lease_expires_at",
        "tenant_id",
        "id",
      ],
      { name: "notification_outbox_push_claim_idx" },
    );
    await queryInterface.addIndex("notification_outbox", ["parent_event_id"], {
      name: "notification_outbox_parent_idx",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("notification_outbox");
  },
};
