import sequelize from "@/configs/db.js";
import { CreationAttributes, Op } from "sequelize";

import { MemberRole, MemberStatus } from "@/constans/index.js";
import { Tenant } from "@/modules/tenant/tenant.model.js";
import { TenantMembership } from "@/modules/tenantMembership/tenantMembership.model.js";
import { User } from "@/modules/user/user.model.js";

const TOTAL_MEMBERS = 900;
const TEST_TENANT_SLUG = "shamsul-huda-mess";
const BATCH_SIZE = 500;

export const seedTestMembers = async () => {
  const transaction = await sequelize.transaction();

  try {
    const tenant = await Tenant.findOne({
      attributes: ["id"],
      where: { slug: TEST_TENANT_SLUG },
      transaction,
    });

    if (!tenant) {
      throw new Error(
        `Tenant "${TEST_TENANT_SLUG}" not found. Run tenant seeder first.`,
      );
    }

    const emails = Array.from(
      { length: TOTAL_MEMBERS },
      (_, index) => `test${index + 1}@gmail.com`,
    );

    // 1. Fetch existing users in one query.
    const existingUsers = await User.findAll({
      attributes: ["id", "email"],
      where: {
        email: { [Op.in]: emails },
      },
      transaction,
    });

    const existingUserMap = new Map(
      existingUsers.map((user) => [user.email, user.id]),
    );

    // 2. Create only missing users in batches.
    const missingUsers: CreationAttributes<User>[] = emails
      .filter((email) => !existingUserMap.has(email))
      .map((email) => {
        const index = Number(email.match(/\d+/)?.[0]);

        return {
          name: `Test${index}`,
          email,
          password: "@test123",
          role: MemberRole.MEMBER,
          status: "active",
          isVerified: true,
        };
      });

    let createdUsers = 0;

    for (let i = 0; i < missingUsers.length; i += BATCH_SIZE) {
      const batch = missingUsers.slice(i, i + BATCH_SIZE);

      await User.bulkCreate(batch, {
        individualHooks: true,
        transaction,
      });

      createdUsers += batch.length;
    }

    // 3. Fetch all test users after bulk creation.
    const allUsers = await User.findAll({
      attributes: ["id", "email"],
      where: {
        email: { [Op.in]: emails },
      },
      transaction,
    });

    const userIds = allUsers.map((user) => user.id);

    if (userIds.length !== TOTAL_MEMBERS) {
      throw new Error(
        `Expected ${TOTAL_MEMBERS} users, found ${userIds.length}.`,
      );
    }

    // 4. Fetch existing memberships in one query.
    const existingMemberships = await TenantMembership.findAll({
      attributes: ["userId"],
      where: {
        tenantId: tenant.id,
        userId: { [Op.in]: userIds },
      },
      paranoid: false,
      transaction,
    });

    const existingMembershipIds = new Set(
      existingMemberships.map((membership) => membership.userId),
    );

    // 5. Prepare only missing memberships.
    const missingMemberships = userIds
      .filter((userId) => !existingMembershipIds.has(userId))
      .map((userId) => ({
        tenantId: tenant.id,
        userId,
        role: MemberRole.MEMBER,
        status: MemberStatus.ACTIVE,
        joinedAt: new Date(),
        invitedBy: null,
      }));

    // 6. Bulk insert memberships.
    for (let i = 0; i < missingMemberships.length; i += BATCH_SIZE) {
      const batch = missingMemberships.slice(i, i + BATCH_SIZE);

      await TenantMembership.bulkCreate(batch, {
        ignoreDuplicates: true,
        transaction,
      });
    }

    await transaction.commit();

    console.log("✅ Test members seeded successfully.");
    console.log(`New users: ${createdUsers}`);
    console.log(`Existing users: ${TOTAL_MEMBERS - createdUsers}`);
    console.log(`New memberships: ${missingMemberships.length}`);

    return {
      createdUsers,
      existingUsers: TOTAL_MEMBERS - createdUsers,
      createdMemberships: missingMemberships.length,
    };
  } catch (error) {
    await transaction.rollback();

    console.error("❌ Test member seeding failed:", error);
    throw error;
  }
};

seedTestMembers()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
