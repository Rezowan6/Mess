"use strict";

// Only the settlement domain changes. Other modules keep their own rules.
const TARGETS = [
  {
    table: "settlements",
    column: "meal_session_id",
    referencedTable: "meal_sessions",
  },
  { table: "settlements", column: "member_id", referencedTable: "users" },
  { table: "settlements", column: "payer_id", referencedTable: "users" },
  { table: "settlements", column: "payee_id", referencedTable: "users" },
  {
    table: "settlement_confirmations",
    column: "tenant_id",
    referencedTable: "tenants",
  },
];

const recreate = async (queryInterface, target, onDelete) => {
  const [rows] = await queryInterface.sequelize.query(
    `SELECT CONSTRAINT_NAME AS name
     FROM information_schema.KEY_COLUMN_USAGE
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = :table
       AND COLUMN_NAME = :column
       AND REFERENCED_TABLE_NAME = :referencedTable`,
    { replacements: target },
  );

  for (const row of rows) {
    await queryInterface.sequelize.query(
      `ALTER TABLE \`${target.table}\` DROP FOREIGN KEY \`${row.name}\``,
    );
  }

  await queryInterface.addConstraint(target.table, {
    fields: [target.column],
    type: "foreign key",
    name: `fk_${target.table}_${target.column}`,
    references: { table: target.referencedTable, field: "id" },
    onUpdate: "CASCADE",
    onDelete,
  });
};

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    for (const target of TARGETS) {
      await recreate(queryInterface, target, "RESTRICT");
    }
  },

  // Warning: this puts the CASCADE delete back, which is less safe
  async down(queryInterface) {
    for (const target of TARGETS) {
      await recreate(queryInterface, target, "CASCADE");
    }
  },
};
