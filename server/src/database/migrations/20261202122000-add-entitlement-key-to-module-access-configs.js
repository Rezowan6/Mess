"use strict";

import { DataTypes } from "sequelize";

export default {
  async up(queryInterface) {
    await queryInterface.addColumn("module_access_configs", "entitlement_key", {
      type: DataTypes.STRING(100),
      allowNull: true,
    });

    await queryInterface.sequelize.query(`
      UPDATE module_access_configs
      SET entitlement_key = CASE module_key
        WHEN 'expenses' THEN 'expense_management'
        ELSE module_key
      END
    `);

    await queryInterface.addIndex(
      "module_access_configs",
      ["entitlement_key"],
      {
        name: "idx_module_access_configs_entitlement_key",
      },
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      "module_access_configs",
      "idx_module_access_configs_entitlement_key",
    );

    await queryInterface.removeColumn(
      "module_access_configs",
      "entitlement_key",
    );
  },
};
