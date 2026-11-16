import sequelize from "@/configs/db.js";
import { MemberRole, MemberStatus } from "@/constans/index.js";
import {
  MEAL_SESSION_STATUS,
  MealSessionStatus,
} from "@/modules/mealSession/mealSession.interface.js";
import {
  MEAL_REQUEST_STATUSES,
  MealRequestStatus,
} from "@/modules/mealRequest/mealRequest.interface.js";
import { Tenant } from "@/modules/tenant/tenant.model.js";
import { User } from "@/modules/user/user.model.js";
import { TenantMembership } from "@/modules/tenantMembership/tenantMembership.model.js";
import { MealSession } from "@/modules/mealSession/mealSession.model.js";
import { MealPreference } from "@/modules/MealPreference/mealPreference.model.js";
import { MealRequest } from "@/modules/mealRequest/mealRequest.model.js";
import { appTime } from "@/configs/time.js";
import { Op } from "sequelize";

const TEST_TENANT_SLUG = "test-automation-mess";
const TEST_USERS = [
  { name: "Test Admin", email: "test.admin@mess.com", role: MemberRole.ADMIN },
  {
    name: "Test Manager",
    email: "test.manager@mess.com",
    role: MemberRole.MANAGER,
  },
  {
    name: "Test Member 1",
    email: "test.member1@mess.com",
    role: MemberRole.MEMBER,
  },
  {
    name: "Test Member 2",
    email: "test.member2@mess.com",
    role: MemberRole.MEMBER,
  },
  {
    name: "Test Member 3",
    email: "test.member3@mess.com",
    role: MemberRole.MEMBER,
  },
];

async function seedTestData() {
  const transaction = await sequelize.transaction();

  try {
    // 1. Create/Find Active Tenant
    const [tenant] = await Tenant.findOrCreate({
      where: { slug: TEST_TENANT_SLUG },
      defaults: {
        name: "Test Automation Mess",
        slug: TEST_TENANT_SLUG,
        status: "active",
      },
      transaction,
    });
    console.log(`✅ Tenant: ${tenant.name} (ID: ${tenant.id})`);

    // 2. Create/Find Users
    const createdUsers = [];
    for (const userData of TEST_USERS) {
      const [user] = await User.findOrCreate({
        where: { email: userData.email },
        defaults: {
          name: userData.name,
          email: userData.email,
          password: "@Test123456",
          role: userData.role,
          status: "active",
          isVerified: true,
        },
        transaction,
      });
      createdUsers.push(user);
    }
    console.log(`✅ Users: ${createdUsers.length} created/found`);

    // 3. Create/Find Memberships
    for (const user of createdUsers) {
      await TenantMembership.findOrCreate({
        where: { tenantId: tenant.id, userId: user.id },
        defaults: {
          tenantId: tenant.id,
          userId: user.id,
          role: user.role,
          status: MemberStatus.ACTIVE,
          joinedAt: new Date(),
        },
        transaction,
      });
    }
    console.log(`✅ Memberships: ${createdUsers.length} created`);

    // 4. Create/Find Open Meal Session (current month)
    const now = appTime();
    const currentMonth = now.month() + 1;
    const currentYear = now.year();

    const [mealSession] = await MealSession.findOrCreate({
      where: {
        tenantId: tenant.id,
        year: currentYear,
        month: currentMonth,
        sessionNumber: 1,
      },
      defaults: {
        tenantId: tenant.id,
        year: currentYear,
        month: currentMonth,
        sessionNumber: 1,
        status: MEAL_SESSION_STATUS.OPEN,
        openedBy: createdUsers[0]?.id,
        openedAt: new Date(),
      },
      transaction,
    });
    console.log(
      `✅ Meal Session: ID ${mealSession.id} (${currentYear}-${currentMonth})`,
    );

    // 5. Create/Find Active Meal Preferences for each member
    for (const user of createdUsers) {
      await MealPreference.findOrCreate({
        where: {
          tenantId: tenant.id,
          mealSessionId: mealSession.id,
          userId: user.id,
        },
        defaults: {
          tenantId: tenant.id,
          mealSessionId: mealSession.id,
          userId: user.id,
          breakfast: 1,
          lunch: 1,
          dinner: 1,
          guestMeal: 0,
          isActive: true,
        },
        transaction,
      });
    }
    console.log(
      `✅ Meal Preferences: ${createdUsers.length} created (Breakfast:1, Lunch:1, Dinner:1, Guest:0)`,
    );

    // 6. Create Pending Meal Requests for TODAY (for approval test)
    const today = appTime().format("YYYY-MM-DD");
    const todayDate = appTime(today).startOf("day").toDate();

    const pendingRequests = [
      {
        userId: createdUsers[2]?.id,
        breakfast: 1,
        lunch: 1,
        dinner: 1,
        guestMeal: 0,
      },
      {
        userId: createdUsers[3]?.id,
        breakfast: 1,
        lunch: 0,
        dinner: 1,
        guestMeal: 2,
      },
      {
        userId: createdUsers[4]?.id,
        breakfast: 0,
        lunch: 1,
        dinner: 0,
        guestMeal: 1,
      },
    ];

    for (const req of pendingRequests) {
      await MealRequest.findOrCreate({
        where: {
          tenantId: tenant.id,
          mealSessionId: mealSession.id,
          userId: req.userId,
          date: todayDate,
        },
        defaults: {
          tenantId: tenant.id,
          mealSessionId: mealSession.id,
          userId: req.userId!,
          date: todayDate,
          calendarDate: today,
          breakfast: req.breakfast,
          lunch: req.lunch,
          dinner: req.dinner,
          guestMeal: req.guestMeal,
          status: MEAL_REQUEST_STATUSES.PENDING,
        },
        transaction,
      });
    }
    console.log(
      `✅ Pending Meal Requests: ${pendingRequests.length} created for ${today}`,
    );

    await transaction.commit();

    console.log("\n🎉 Test data seeded successfully!");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`Tenant: ${tenant.name} (ID: ${tenant.id})`);
    console.log(`Meal Session: ID ${mealSession.id} (Status: OPEN)`);
    console.log(`Members: ${createdUsers.length} (All ACTIVE)`);
    console.log(`Preferences: Breakfast=1, Lunch=1, Dinner=1, Guest=0`);
    console.log(`Pending Requests: ${pendingRequests.length} for ${today}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    return { tenant, mealSession, users: createdUsers };
  } catch (error) {
    await transaction.rollback();
    console.error("❌ Test data seeding failed:", error);
    throw error;
  }
}

async function run() {
  try {
    await sequelize.authenticate();
    console.log("🔌 Database connected");
    await seedTestData();
    process.exit(0);
  } catch (error) {
    console.error("❌ Failed:", error);
    process.exit(1);
  }
}

run();
