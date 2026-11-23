"use strict";

import { DataTypes } from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface) {
    await queryInterface.changeColumn("meal_requests", "breakfast", {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: true,
    });

    await queryInterface.changeColumn("meal_requests", "lunch", {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: true,
    });

    await queryInterface.changeColumn("meal_requests", "dinner", {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: true,
    });

    await queryInterface.changeColumn("meal_requests", "guest_meal", {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: true,
      defaultValue: 0,
    });

    await queryInterface.changeColumn("meal_preferences", "breakfast", {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: false,
      defaultValue: 1,
    });

    await queryInterface.changeColumn("meal_preferences", "lunch", {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: false,
      defaultValue: 1,
    });

    await queryInterface.changeColumn("meal_preferences", "dinner", {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: false,
      defaultValue: 1,
    });

    await queryInterface.changeColumn("meal_preferences", "guest_meal", {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.changeColumn("meal_entries", "breakfast", {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: true,
    });

    await queryInterface.changeColumn("meal_entries", "lunch", {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: true,
    });

    await queryInterface.changeColumn("meal_entries", "dinner", {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: true,
    });

    await queryInterface.changeColumn("meal_entries", "guest_meal", {
      type: DataTypes.DECIMAL(10, 1),
      allowNull: true,
      defaultValue: 0,
    });
  },

  async down(queryInterface) {
    await queryInterface.changeColumn("meal_requests", "breakfast", {
      type: DataTypes.DECIMAL(10, 0),
      allowNull: true,
    });

    await queryInterface.changeColumn("meal_requests", "lunch", {
      type: DataTypes.DECIMAL(10, 0),
      allowNull: true,
    });

    await queryInterface.changeColumn("meal_requests", "dinner", {
      type: DataTypes.DECIMAL(10, 0),
      allowNull: true,
    });

    await queryInterface.changeColumn("meal_requests", "guest_meal", {
      type: DataTypes.DECIMAL(10, 0),
      allowNull: true,
      defaultValue: 0,
    });

    await queryInterface.changeColumn("meal_preferences", "breakfast", {
      type: DataTypes.DECIMAL(10, 0),
      allowNull: false,
      defaultValue: 1,
    });

    await queryInterface.changeColumn("meal_preferences", "lunch", {
      type: DataTypes.DECIMAL(10, 0),
      allowNull: false,
      defaultValue: 1,
    });

    await queryInterface.changeColumn("meal_preferences", "dinner", {
      type: DataTypes.DECIMAL(10, 0),
      allowNull: false,
      defaultValue: 1,
    });

    await queryInterface.changeColumn("meal_preferences", "guest_meal", {
      type: DataTypes.DECIMAL(10, 0),
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.changeColumn("meal_entries", "breakfast", {
      type: DataTypes.DECIMAL(10, 0),
      allowNull: true,
    });

    await queryInterface.changeColumn("meal_entries", "lunch", {
      type: DataTypes.DECIMAL(10, 0),
      allowNull: true,
    });

    await queryInterface.changeColumn("meal_entries", "dinner", {
      type: DataTypes.DECIMAL(10, 0),
      allowNull: true,
    });

    await queryInterface.changeColumn("meal_entries", "guest_meal", {
      type: DataTypes.DECIMAL(10, 0),
      allowNull: true,
      defaultValue: 0,
    });
  },
};
