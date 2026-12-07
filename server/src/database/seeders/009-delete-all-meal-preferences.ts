import sequelize from "@/configs/db.js";
import { MealPreference } from "@/modules/MealPreference/mealPreference.model.js";

export const seedDeleteAllMealPreferences = async () => {
  const transaction = await sequelize.transaction();

  try {
    const deletedCount = await MealPreference.destroy({
      where: {},
      force: true,
      transaction,
    });

    await transaction.commit();

    console.log(
      `✅ All meal preferences deleted successfully. Total: ${deletedCount}`,
    );

    return deletedCount;
  } catch (error) {
    await transaction.rollback();

    console.error("❌ Meal preference deletion failed:", error);
    throw error;
  }
};
