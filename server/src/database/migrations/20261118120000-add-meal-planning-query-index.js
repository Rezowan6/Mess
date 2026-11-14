export default {
  async up(queryInterface) {
    await queryInterface.addIndex(
      "meal_requests",
      ["tenant_id", "meal_session_id", "status", "date", "user_id"],
      { name: "meal_requests_daily_planning_cursor_index" },
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "meal_requests",
      "meal_requests_daily_planning_cursor_index",
    );
  },
};
