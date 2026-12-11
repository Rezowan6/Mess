"use strict";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    // Drop the existing CASCADE FK constraint on parent_event_id.
    const [rows] = await queryInterface.sequelize.query(
      `SELECT CONSTRAINT_NAME AS name
       FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'notification_outbox'
         AND COLUMN_NAME = 'parent_event_id'
         AND REFERENCED_TABLE_NAME = 'notification_outbox'`,
    );

    for (const row of rows) {
      await queryInterface.sequelize.query(
        `ALTER TABLE \`notification_outbox\` DROP FOREIGN KEY \`${row.name}\``,
      );
    }

    // Recreate with RESTRICT so deleting a parent does not cascade-delete children.
    await queryInterface.addConstraint("notification_outbox", {
      fields: ["parent_event_id"],
      type: "foreign key",
      name: "fk_notification_outbox_parent_event_id",
      references: { table: "notification_outbox", field: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });
  },

  async down(queryInterface) {
    // Drop the RESTRICT FK constraint.
    const [rows] = await queryInterface.sequelize.query(
      `SELECT CONSTRAINT_NAME AS name
       FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'notification_outbox'
         AND COLUMN_NAME = 'parent_event_id'
         AND REFERENCED_TABLE_NAME = 'notification_outbox'`,
    );

    for (const row of rows) {
      await queryInterface.sequelize.query(
        `ALTER TABLE \`notification_outbox\` DROP FOREIGN KEY \`${row.name}\``,
      );
    }

    // Restore the original CASCADE behavior.
    await queryInterface.addConstraint("notification_outbox", {
      fields: ["parent_event_id"],
      type: "foreign key",
      name: "fk_notification_outbox_parent_event_id",
      references: { table: "notification_outbox", field: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    });
  },
};
