import { DataTypes } from "sequelize";

export default {
  async up(queryInterface) {
    await queryInterface.createTable("push_subscriptions", {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },

      user_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },

      endpoint: {
        type: DataTypes.TEXT,
        allowNull: false,
      },

      endpoint_hash: {
        type: DataTypes.CHAR(64),
        allowNull: false,
      },

      p256dh: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },

      auth: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },

      expiration_time: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
      },

      user_agent: {
        type: DataTypes.STRING(512),
        allowNull: true,
        defaultValue: null,
      },

      last_used_at: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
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

    await queryInterface.addIndex("push_subscriptions", ["endpoint_hash"], {
      unique: true,
      name: "push_subscriptions_endpoint_hash_unique",
    });

    await queryInterface.addIndex("push_subscriptions", ["user_id"], {
      name: "push_subscriptions_user_id_index",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("push_subscriptions");
  },
};
