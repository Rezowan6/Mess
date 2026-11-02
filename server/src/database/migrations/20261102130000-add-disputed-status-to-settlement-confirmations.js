import { DataTypes, QueryTypes } from "sequelize";

const STATUSES = ["PENDING", "CONFIRMED", "REJECTED", "DISPUTED"];
const LEGACY_STATUSES = ["PENDING", "CONFIRMED", "REJECTED"];

export default {
  async up(queryInterface) {
    await queryInterface.changeColumn("settlement_confirmations", "status", {
      type: DataTypes.ENUM(...STATUSES),
      allowNull: false,
      defaultValue: "PENDING",
    });
  },

  async down(queryInterface) {
    const [result] = await queryInterface.sequelize.query(
      "SELECT COUNT(*) AS count FROM settlement_confirmations WHERE status = 'DISPUTED'",
      { type: QueryTypes.SELECT },
    );

    if (Number(result?.count) > 0) {
      throw new Error(
        "Cannot remove DISPUTED confirmation status while disputed records exist.",
      );
    }

    await queryInterface.changeColumn(
      "settlement_confirmations",
      "status",
      {
        type: DataTypes.ENUM(...LEGACY_STATUSES),
        allowNull: false,
        defaultValue: "PENDING",
      },
    );
  },
};
