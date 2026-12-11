import sequelize from "@/configs/db.js";

import { seedPlans } from "./seeders/001-plan.seed.js";
import { seedFeatures } from "./seeders/002-feature.seed.js";
import { seedPlanFeatures } from "./seeders/003-planFeature.seed.js";
import { seedSystemOwner } from "./seeders/004-systemOwner.seed.js";
import { seedSystemOwnerRole } from "./seeders/005-systemOwnerRole.seed.js";
import { seedUsers } from "./seeders/006-user.seeder.js";
import { seedTenant } from "./seeders/007-tenant.seeder.js";
import { seedMemberships } from "./seeders/008-membership.seeder.js";
import { seedDeleteAllMealPreferences } from "./seeders/009-delete-all-meal-preferences.js";

async function runSeeder() {
  try {
    await sequelize.authenticate();

    await seedPlans();

    await seedFeatures();

    await seedPlanFeatures();

    await seedSystemOwner();

    await seedSystemOwnerRole();

    await seedUsers();

    await seedTenant();

    await seedMemberships();

    // await seedDeleteAllMealPreferences();

    console.log("Seeder completed");

    process.exit();
  } catch (error) {
    console.log(error);

    process.exit(1);
  }
}

runSeeder();
