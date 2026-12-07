"use strict";

import { DataTypes } from "sequelize";

/** @type {import("sequelize-cli").Migration} */
export default {
  async up(queryInterface) {
    await queryInterface.addColumn("refresh_tokens", "family_id", {
      type: DataTypes.STRING(64),
      allowNull: true,
    });

    await queryInterface.sequelize.query(
      "UPDATE `refresh_tokens` SET `family_id` = CONCAT('legacy-', `id`) WHERE `family_id` IS NULL",
    );

    await queryInterface.changeColumn("refresh_tokens", "family_id", {
      type: DataTypes.STRING(64),
      allowNull: false,
    });

    await queryInterface.addColumn(
      "refresh_tokens",
      "replaced_by_token_hash",
      {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
    );

    await queryInterface.addColumn("refresh_tokens", "rotated_at", {
      type: DataTypes.DATE,
      allowNull: true,
    });

    await queryInterface.addIndex("refresh_tokens", ["family_id"], {
      name: "refresh_tokens_family_id_index",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "refresh_tokens",
      "refresh_tokens_family_id_index",
    );
    await queryInterface.removeColumn("refresh_tokens", "rotated_at");
    await queryInterface.removeColumn(
      "refresh_tokens",
      "replaced_by_token_hash",
    );
    await queryInterface.removeColumn("refresh_tokens", "family_id");
  },
};
