import sequelize from "@/configs/db.js";
import { Tenant } from "@/modules/tenant/tenant.model.js";
import { TenantMembership } from "@/modules/tenantMembership/tenantMembership.model.js";
import { User } from "@/modules/user/user.model.js";
import { Op } from "sequelize";

const TEST_TENANT_SLUG = "shamsul-huda-mess";
const EXPECTED_TOTAL = 1019;
const KEEP_MEMBERS = 119;

export const deleteLast900TestMembers = async () => {
  const transaction = await sequelize.transaction();

  try {
    const tenant = await Tenant.findOne({
      attributes: ["id"],
      where: { slug: TEST_TENANT_SLUG },
      transaction,
    });

    if (!tenant) {
      throw new Error(`Tenant "${TEST_TENANT_SLUG}" not found.`);
    }

    // Include soft-deleted memberships.
    const memberships = await TenantMembership.findAll({
      attributes: ["id", "userId"],
      where: { tenantId: tenant.id },
      order: [["id", "ASC"]],
      paranoid: false,
      transaction,
    });

    if (memberships.length !== EXPECTED_TOTAL) {
      throw new Error(
        `Expected ${EXPECTED_TOTAL} total memberships (including soft-deleted), found ${memberships.length}. Aborting cleanup.`,
      );
    }

    const membershipsToDelete = memberships.slice(KEEP_MEMBERS);

    const userIdsToCheck = [
      ...new Set(membershipsToDelete.map((membership) => membership.userId)),
    ];

    const membershipIds = membershipsToDelete.map(
      (membership) => membership.id,
    );

    // Permanently delete the last 900 memberships in one bulk query.
    await TenantMembership.destroy({
      where: {
        id: { [Op.in]: membershipIds },
      },
      force: true,
      transaction,
    });

    // Check whether these users have any other active tenant membership.
    const remainingMemberships = await TenantMembership.findAll({
      attributes: ["userId"],
      where: {
        userId: { [Op.in]: userIdsToCheck },
      },
      transaction,
    });

    const remainingUserIds = new Set(
      remainingMemberships.map((membership) => membership.userId),
    );

    const orphanUserIds = userIdsToCheck.filter(
      (userId) => !remainingUserIds.has(userId),
    );

    // Permanently delete users without any remaining active membership.
    if (orphanUserIds.length > 0) {
      await User.destroy({
        where: {
          id: { [Op.in]: orphanUserIds },
        },
        force: true,
        transaction,
      });
    }

    await transaction.commit();

    console.log("✅ Permanent cleanup completed.");
    console.log(`Kept memberships: ${KEEP_MEMBERS}`);
    console.log(`Permanently deleted memberships: ${membershipIds.length}`);
    console.log(`Permanently deleted users: ${orphanUserIds.length}`);

    return {
      keptMembers: KEEP_MEMBERS,
      deletedMembers: membershipIds.length,
      deletedUsers: orphanUserIds.length,
    };
  } catch (error) {
    await transaction.rollback();
    console.error("❌ Member cleanup failed:", error);
    throw error;
  }
};

deleteLast900TestMembers()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
