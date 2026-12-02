"use strict";

import { DataTypes } from "sequelize";

const modules = [
  {
    module_key: "auth",
    display_name: "Auth",
    access_mode: "FREE",
    always_free: true,
  },
  {
    module_key: "user",
    display_name: "User Management",
    access_mode: "FREE",
    always_free: true,
  },
  {
    module_key: "auditLog",
    display_name: "Audit Log",
  },
  {
    module_key: "currentBill",
    display_name: "Current Bill",
  },
  {
    module_key: "dashboard",
    display_name: "Dashboard",
  },
  {
    module_key: "deposit",
    display_name: "Deposit",
  },
  {
    module_key: "egg",
    display_name: "Egg",
  },
  {
    module_key: "expenses",
    display_name: "Expenses",
  },
  {
    module_key: "khalaBill",
    display_name: "Khala Bill",
  },
  {
    module_key: "mealEntry",
    display_name: "Meal Entry",
  },
  {
    module_key: "mealPlanning",
    display_name: "Meal Planning",
  },
  {
    module_key: "mealPreference",
    display_name: "Meal Preference",
  },
  {
    module_key: "mealRequest",
    display_name: "Meal Request",
  },
  {
    module_key: "mealRequestApprovedJob",
    display_name: "Meal Request Approved Job",
  },
  {
    module_key: "mealRequestGenerationJob",
    display_name: "Meal Request Generation Job",
  },
  {
    module_key: "mealRequestNotification",
    display_name: "Meal Request Notification",
  },
  {
    module_key: "mealSession",
    display_name: "Meal Session",
  },
  {
    module_key: "mealSetting",
    display_name: "Meal Setting",
  },
  {
    module_key: "monthlyCalculation",
    display_name: "Monthly Calculation",
  },
  {
    module_key: "monthlyCharge",
    display_name: "Monthly Charge",
  },
  {
    module_key: "myProfile",
    display_name: "My Profile",
  },
  {
    module_key: "notice",
    display_name: "Notice",
  },
  {
    module_key: "notification",
    display_name: "Notification",
  },
  {
    module_key: "partyExpense",
    display_name: "Party Expense",
  },
  {
    module_key: "partyExpenseMember",
    display_name: "Party Expense Member",
  },
  {
    module_key: "rice",
    display_name: "Rice",
  },
  {
    module_key: "ricePayment",
    display_name: "Rice Payment",
  },
  {
    module_key: "settlement",
    display_name: "Settlement",
  },
  {
    module_key: "settlementConfirmation",
    display_name: "Settlement Confirmation",
  },
  {
    module_key: "soldProduct",
    display_name: "Sold Product",
  },
];

const now = new Date();

export default {
  async up(queryInterface) {
    await queryInterface.createTable("module_access_configs", {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      module_key: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
      display_name: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },
      access_mode: {
        type: DataTypes.ENUM("FREE", "PAID"),
        allowNull: false,
        defaultValue: "FREE",
      },
      always_free: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    });

    await queryInterface.addIndex(
      "module_access_configs",
      ["access_mode", "is_active"],
      {
        name: "idx_module_access_configs_mode_active",
      },
    );

    await queryInterface.bulkInsert(
      "module_access_configs",
      modules.map((module) => ({
        module_key: module.module_key,
        display_name: module.display_name,
        access_mode: module.access_mode ?? "FREE",
        always_free: module.always_free ?? false,
        is_active: true,
        created_at: now,
        updated_at: now,
      })),
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable("module_access_configs");
  },
};
