import sequelize from "@/configs/db.js";

import { MemberRole, MemberStatus } from "@/constans/index.js";
import {
  RealtimeAction,
  RealtimeResource,
} from "@/socket/realtime.constant.js";
import { SocketEvent } from "@/socket/socket-event.js";
import { socketService } from "@/socket/socket.service.js";
import { getAppDate, getCurrentMonthAndYear } from "@/utils/date.util.js";
import { generateSlug } from "@/utils/generate.slug.js";
import { ApiError } from "@/utils/index.js";
import { MealSessionStatus } from "../mealSession/mealSession.interface.js";
import { mealSessionRepository } from "../mealSession/mealSession.repository.js";
import { membershipRepository } from "../tenantMembership/tenantMembership.repository.js";
import { tenantRepository } from "./tenant.repository.js";

class TenantService {
  async create(id: number, name: string) {
    const result = await sequelize.transaction(async (transaction) => {
      const slug = generateSlug(name);

      const exists = await tenantRepository.findOne({
        slug,
      });

      if (exists) {
        throw new ApiError(409, "Tenant slug already exists");
      }

      /*
       * Business rule: any role may create a tenant, but a user can own
       * only one mess as ADMIN. Existing memberships are upgraded to
       * ADMIN for the newly created tenant's owner membership below.
       */
      const existingAdminMembership = await membershipRepository.findOne({
        userId: id,
        role: MemberRole.ADMIN,
      });

      if (existingAdminMembership) {
        throw new ApiError(409, "One user can own only one mess");
      }

      const tenant = await tenantRepository.createWithOptions(
        {
          name,
          slug,
        },
        { transaction },
      );

      /*
       * If the user already holds a tenant membership in another tenant
       * (e.g. as member/manager), create the owner membership for the new
       * tenant; other memberships remain untouched.
       */
      const membership = await membershipRepository.createWithOptions(
        {
          userId: id,
          tenantId: tenant.id,
          role: MemberRole.ADMIN,
          status: MemberStatus.ACTIVE,
        },
        { transaction },
      );

      // First meal session is created together with the tenant
      const { month, year } = getCurrentMonthAndYear();

      const mealSession = await mealSessionRepository.createWithOptions(
        {
          tenantId: tenant.id,
          month,
          year,
          sessionNumber: 1,
          status: MealSessionStatus.OPEN,
          openedBy: id,
          openedAt: getAppDate(),
        },
        { transaction },
      );

      return {
        tenant,
        membership,
        mealSession,
      };
    });

    socketService.emitToTenant(result.tenant.id, SocketEvent.DATA_UPDATED, {
      resource: RealtimeResource.TENANT,
      action: RealtimeAction.CREATED,
      tenantId: result.tenant.id,
      mealSessionId: result.mealSession.id,
    });

    return result;
  }
}
export const tenantService = new TenantService();
