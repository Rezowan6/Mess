"use strict";

const findReferences = async (queryInterface) => {
  const [rows] = await queryInterface.sequelize.query(`
    SELECT TABLE_NAME AS tableName, CONSTRAINT_NAME AS name
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = DATABASE()
      AND REFERENCED_TABLE_NAME = 'settlements'
      AND REFERENCED_COLUMN_NAME = 'id'
  `);
  return rows;
};

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    const sql = (statement) => queryInterface.sequelize.query(statement);

    // Only settlement_confirmations may reference settlements.id
    const references = await findReferences(queryInterface);
    const unexpected = references.filter(
      (row) => row.tableName !== "settlement_confirmations",
    );
    if (unexpected.length > 0) {
      throw new Error(
        `Unexpected foreign keys reference settlements.id: ${unexpected
          .map((row) => `${row.tableName}.${row.name}`)
          .join(", ")}. Review them before changing the column type.`,
      );
    }

    const [orphans] = await sql(`
      SELECT COUNT(*) AS total
      FROM settlement_confirmations c
      LEFT JOIN settlements s ON s.id = c.settlement_id
      WHERE s.id IS NULL
    `);
    if (Number(orphans[0]?.total ?? 0) > 0) {
      throw new Error(
        "settlement_confirmations has rows without a settlement. Fix them, then run the migration again.",
      );
    }

    for (const row of references) {
      await sql(
        `ALTER TABLE settlement_confirmations DROP FOREIGN KEY \`${row.name}\``,
      );
    }

    await sql(
      "ALTER TABLE settlements MODIFY id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT",
    );
    await sql(
      "ALTER TABLE settlement_confirmations MODIFY id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT",
    );
    await sql(
      "ALTER TABLE settlement_confirmations MODIFY settlement_id BIGINT UNSIGNED NOT NULL",
    );

    await queryInterface.addConstraint("settlement_confirmations", {
      fields: ["settlement_id"],
      type: "foreign key",
      name: "fk_settlement_confirmations_settlement_id",
      references: { table: "settlements", field: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });
  },

  // Warning: this puts the CASCADE delete back, which is less safe
  async down(queryInterface) {
    const sql = (statement) => queryInterface.sequelize.query(statement);

    const [limits] = await sql(`
      SELECT
        (SELECT COALESCE(MAX(id), 0) FROM settlements) AS settlementMax,
        (SELECT COALESCE(MAX(id), 0) FROM settlement_confirmations) AS confirmationMax
    `);
    const limit = 4294967295;
    if (
      Number(limits[0]?.settlementMax) > limit ||
      Number(limits[0]?.confirmationMax) > limit
    ) {
      throw new Error(
        "An id is above 4294967295, so it cannot go back to INT.",
      );
    }

    for (const row of await findReferences(queryInterface)) {
      await sql(
        `ALTER TABLE settlement_confirmations DROP FOREIGN KEY \`${row.name}\``,
      );
    }

    await sql(
      "ALTER TABLE settlement_confirmations MODIFY settlement_id INT UNSIGNED NOT NULL",
    );
    await sql(
      "ALTER TABLE settlement_confirmations MODIFY id INT UNSIGNED NOT NULL AUTO_INCREMENT",
    );
    await sql(
      "ALTER TABLE settlements MODIFY id INT UNSIGNED NOT NULL AUTO_INCREMENT",
    );

    await queryInterface.addConstraint("settlement_confirmations", {
      fields: ["settlement_id"],
      type: "foreign key",
      name: "fk_settlement_confirmations_settlement_id",
      references: { table: "settlements", field: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    });
  },
};
