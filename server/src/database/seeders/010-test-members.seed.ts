
import sequelize from "@/configs/db.js";
import { MemberRole, MemberStatus } from "@/constans/index.js";
import { Tenant } from "@/modules/tenant/tenant.model.js";
import { TenantMembership } from "@/modules/tenantMembership/tenantMembership.model.js";
import { User } from "@/modules/user/user.model.js";

const TOTAL_MEMBERS = 1000;
const TEST_TENANT_SLUG = "shamsul-huda-mess";

export const seedTestMembers = async () => {
  const transaction = await sequelize.transaction();

  try {
    const tenant = await Tenant.findOne({
      where: {
        slug: TEST_TENANT_SLUG,
      },
      transaction,
    });

    if (!tenant) {
      throw new Error(
        `Tenant "${TEST_TENANT_SLUG}" not found. Run tenant seeder first.`,
      );
    }

    let createdUsers = 0;
    let existingUsers = 0;
    let createdMemberships = 0;

    for (let i = 1; i <= TOTAL_MEMBERS; i++) {
      const email = `test${i}@gmail.com`;

      const [user, wasCreated] = await User.findOrCreate({
        where: { email },
        defaults: {
          name: `Test${i}`,
          email,
          password: "@test123",
          role: MemberRole.MEMBER,
          status: "active",
          isVerified: true,
        },
        transaction,
      });

      if (wasCreated) {
        createdUsers++;
      } else {
        existingUsers++;
      }

      const [, membershipCreated] =
        await TenantMembership.findOrCreate({
          where: {
            tenantId: tenant.id,
            userId: user.id,
          },
          defaults: {
            tenantId: tenant.id,
            userId: user.id,
            role: MemberRole.MEMBER,
            status: MemberStatus.ACTIVE,
            joinedAt: new Date(),
            invitedBy: null,
          },
          transaction,
        });

      if (membershipCreated) {
        createdMemberships++;
      }
    }

    await transaction.commit();

    console.log("✅ Test members seeded successfully.");
    console.log(`New users: ${createdUsers}`);
    console.log(`Existing users: ${existingUsers}`);
    console.log(`New memberships: ${createdMemberships}`);

    return {
      createdUsers,
      existingUsers,
      createdMemberships,
    };
  } catch (error) {
    await transaction.rollback();

    console.error("❌ Test member seeding failed:", error);

    throw error;
  }
};

// Run this seeder directly.
seedTestMembers()
  .then(() => {
    process.exit(0);
  })
  .catch(() => {
    process.exit(1);
  });
