"use strict";
import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    await queryInterface.createTable("meal_request_realtime_relay_states", {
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
      generation_cursor: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      approval_cursor: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
      },
      notification_cursor: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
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

    const now = new Date();
    await queryInterface.bulkInsert("meal_request_realtime_relay_states", [
      {
        lock_key: "meal-request-realtime-relay",
        locked_by: null,
        lease_expires_at: null,
        generation_cursor: 0,
        approval_cursor: 0,
        notification_cursor: 0,
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("meal_request_realtime_relay_states");
  },
};
