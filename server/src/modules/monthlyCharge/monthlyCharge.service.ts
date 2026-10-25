import sequelize from "@/configs/db.js";
import { ApiError } from "@/utils/ApiError.js";
import { UniqueConstraintError } from "sequelize";
import type {
  ICreateMonthlyChargeDto,
  IUpdateMonthlyChargeDto,
} from "./monthlyCharge.interface.js";
import { monthlyChargeRepository } from "./monthlyCharge.repository.js";

class MonthlyChargeService {
  async getAll(tenantId: number) {
    return monthlyChargeRepository.findAllByTenant(tenantId);
  }

  async create(data: ICreateMonthlyChargeDto) {
    const { tenantId, createdBy, code, name, amount, description } = data;

    try {
      return await monthlyChargeRepository.create({
        tenantId,
        createdBy,
        updatedBy: createdBy,
        code,
        name,
        amount,
        description: description?.trim() || null,
        isActive: true,
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ApiError(
          409,
          "A monthly charge with this code already exists in this mess.",
        );
      }

      throw error;
    }
  }

  async update(data: IUpdateMonthlyChargeDto) {
    const { id, tenantId, updatedBy, ...changes } = data;

    try {
      return await sequelize.transaction(async (transaction) => {
        const charge = await monthlyChargeRepository.findOneWithOptions({
          where: { id, tenantId },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (!charge) {
          throw new ApiError(404, "Monthly charge not found.");
        }

        const updates: {
          name?: string;
          amount?: number;
          description?: string | null;
          isActive?: boolean;
          updatedBy: number;
        } = { updatedBy };

        if (changes.name !== undefined && changes.name !== charge.name) {
          updates.name = changes.name;
        }

        if (
          changes.amount !== undefined &&
          Number(changes.amount) !== Number(charge.amount)
        ) {
          updates.amount = changes.amount;
        }

        if (changes.description !== undefined) {
          const description = changes.description.trim() || null;
          if (description !== charge.description) {
            updates.description = description;
          }
        }

        if (
          changes.isActive !== undefined &&
          changes.isActive !== charge.isActive
        ) {
          updates.isActive = changes.isActive;
        }

        const hasChanges =
          updates.name !== undefined ||
          updates.amount !== undefined ||
          updates.description !== undefined ||
          updates.isActive !== undefined;

        if (!hasChanges) return charge;

        await charge.update(updates, { transaction });
        return charge;
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ApiError(
          409,
          "A monthly charge with this code already exists in this mess.",
        );
      }

      throw error;
    }
  }
}

export const monthlyChargeService = new MonthlyChargeService();
