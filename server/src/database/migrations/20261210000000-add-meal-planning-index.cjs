"use strict";

const TABLE = "meal_requests";
const INDEX = "idx_meal_requests_planning";

const hasIndex = async (queryInterface) => {
  const indexes = await queryInterface.showIndex(TABLE);
  return indexes.some((index) => index.name === INDEX);
};

module.exports = {
  async up(queryInterface) {
    if (await hasIndex(queryInterface)) return;

    await queryInterface.addIndex(
      TABLE,
      ["tenant_id", "meal_session_id", "status", "date", "user_id"],
      { name: INDEX },
    );
  },

  async down(queryInterface) {
    if (!(await hasIndex(queryInterface))) return;

    await queryInterface.removeIndex(TABLE, INDEX);
  },
};
