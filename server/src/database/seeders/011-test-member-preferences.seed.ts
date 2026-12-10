import sequelize from "@/configs/db.js";
import { MemberRole, MemberStatus } from "@/constans/index.js";
import { MealPreference } from "@/modules/MealPreference/mealPreference.model.js";
import { MealSession } from "@/modules/mealSession/mealSession.model.js";
import { MealSessionStatus } from "@/modules/mealSession/mealSession.interface.js";
import { Tenant } from "@/modules/tenant/tenant.model.js";
import { TenantMembership } from "@/modules/tenantMembership/tenantMembership.model.js";

const TEST_TENANT_SLUG = "shamsul-huda-mess";

export const seedTestMemberPreferences = async () => {
  try {
    const result = await sequelize.transaction(async (transaction) => {
      // 1. Find target tenant.
      const tenant = await Tenant.findOne({
        where: {
          slug: TEST_TENANT_SLUG,
        },
        transaction,
      });

      if (!tenant) {
        throw new Error(`Tenant "${TEST_TENANT_SLUG}" not found.`);
      }

      // 2. Find all active member memberships in the target tenant.
      const memberships = await TenantMembership.findAll({
        where: {
          tenantId: tenant.id,
          role: MemberRole.MEMBER,
          status: MemberStatus.ACTIVE,
        },
        transaction,
      });

      if (memberships.length === 0) {
        throw new Error("No active members found in the target tenant.");
      }

      // 3. Find the current open meal session.
      const mealSession = await MealSession.findOne({
        where: {
          tenantId: tenant.id,
          status: MealSessionStatus.OPEN,
        },
        transaction,
      });

      if (!mealSession) {
        throw new Error(
          "No open meal session found. Open a meal session before running this seeder.",
        );
      }

      let createdPreferences = 0;
      let updatedPreferences = 0;

      // 4. Create or update preferences for all active members.
      for (const membership of memberships) {
        const [preference, created] = await MealPreference.findOrCreate({
          where: {
            tenantId: tenant.id,
            userId: membership.userId,
            mealSessionId: mealSession.id,
          },
          defaults: {
            tenantId: tenant.id,
            userId: membership.userId,
            mealSessionId: mealSession.id,
            breakfast: 1,
            lunch: 1,
            dinner: 1,
            guestMeal: 0,
            isActive: true,
          },
          transaction,
        });

        if (created) {
          createdPreferences++;
        } else {
          await preference.update(
            {
              breakfast: 1,
              lunch: 1,
              dinner: 1,
              guestMeal: 0,
              isActive: true,
            },
            { transaction },
          );

          updatedPreferences++;
        }
      }

      return {
        totalMembers: memberships.length,
        mealSessionId: mealSession.id,
        createdPreferences,
        updatedPreferences,
      };
    });

    console.log("✅ Member preferences seeded successfully.");
    console.log(`Total members: ${result.totalMembers}`);
    console.log(`Meal session ID: ${result.mealSessionId}`);
    console.log(`Created preferences: ${result.createdPreferences}`);
    console.log(`Updated preferences: ${result.updatedPreferences}`);

    return result;
  } catch (error) {
    console.error("❌ Member preference seeding failed:", error);
    throw error;
  } finally {
    await sequelize.close();
  }
};

seedTestMemberPreferences().catch(() => {
  process.exitCode = 1;
});
