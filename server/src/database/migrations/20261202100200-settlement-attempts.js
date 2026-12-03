"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    const sql = (statement) => queryInterface.sequelize.query(statement);

    // Preflight: the unique index below cannot be built over duplicates, and
    // nothing is merged or deleted silently.
    const [duplicates] = await sql(`
      SELECT tenant_id, meal_session_id, member_id, COUNT(*) AS total
      FROM settlements
      WHERE status NOT IN ('CANCELLED', 'EXPIRED')
      GROUP BY tenant_id, meal_session_id, member_id
      HAVING COUNT(*) > 1
    `);
    if (duplicates.length > 0) {
      throw new Error(
        `${duplicates.length} member(s) have more than one active settlement in the same meal session. Cancel or resolve the extra ones, then run the migration again.`,
      );
    }

    await queryInterface.addColumn("settlements", "attempt_number", {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 1,
    });
    await queryInterface.addColumn("settlements", "previous_attempt_id", {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true,
    });
    await queryInterface.addColumn("settlements", "root_settlement_id", {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: true,
    });

    // Every existing settlement is attempt 1 of its own chain
    await sql(
      "UPDATE settlements SET root_settlement_id = id WHERE root_settlement_id IS NULL",
    );

    // CANCELLED and EXPIRED get a NULL slot, so they never block a new attempt.
    // VIRTUAL, like the other generated columns in this project.
    await sql(`
      ALTER TABLE settlements
      ADD COLUMN active_slot TINYINT
      GENERATED ALWAYS AS (IF(status IN ('CANCELLED', 'EXPIRED'), NULL, 1)) VIRTUAL
    `);
    await queryInterface.addIndex(
      "settlements",
      ["tenant_id", "meal_session_id", "member_id", "active_slot"],
      { unique: true, name: "settlements_active_attempt_unique" },
    );

    await queryInterface.addConstraint("settlements", {
      fields: ["previous_attempt_id"],
      type: "foreign key",
      name: "fk_settlements_previous_attempt_id",
      references: { table: "settlements", field: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });
    await queryInterface.addConstraint("settlements", {
      fields: ["root_settlement_id"],
      type: "foreign key",
      name: "fk_settlements_root_settlement_id",
      references: { table: "settlements", field: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });
  },

  // Warning: rolling back drops the attempt chain information
  async down(queryInterface) {
    const sql = (statement) => queryInterface.sequelize.query(statement);

    await sql(
      "ALTER TABLE settlements DROP FOREIGN KEY fk_settlements_previous_attempt_id",
    );
    await sql(
      "ALTER TABLE settlements DROP FOREIGN KEY fk_settlements_root_settlement_id",
    );
    await queryInterface.removeIndex(
      "settlements",
      "settlements_active_attempt_unique",
    );
    await queryInterface.removeColumn("settlements", "active_slot");
    await queryInterface.removeColumn("settlements", "root_settlement_id");
    await queryInterface.removeColumn("settlements", "previous_attempt_id");
    await queryInterface.removeColumn("settlements", "attempt_number");
  },
};
