"use strict";

/** @type {import('sequelize-cli').Migration} */

export default {
  async up(queryInterface) {
    await queryInterface.addIndex(
      "notifications",
      ["tenant_id", "user_id", "meal_session_id", "is_read"],
      {
        name: "notification_unread_latest_index",
      },
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "notifications",
      "notification_unread_latest_index",
    );
  },
};
