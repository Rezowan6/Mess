"use strict";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    await queryInterface.addIndex(
      "meal_entries",
      ["tenant_id", "meal_session_id", "date"],
      {
        name: "meal_entries_tenant_session_date_index",
      },
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "meal_entries",
      "meal_entries_tenant_session_date_index",
    );
  },
};
