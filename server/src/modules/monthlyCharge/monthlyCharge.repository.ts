import { BaseRepository } from "@/common/repo/base.repository.js";
import { MonthlyCharge } from "./monthlyCharge.model.js";

class MonthlyChargeRepository extends BaseRepository<MonthlyCharge> {
  constructor() {
    super(MonthlyCharge);
  }

  async findAllByTenant(tenantId: number) {
    return this.findAll({
      where: { tenantId },
      order: [
        ["isActive", "DESC"],
        ["name", "ASC"],
      ],
    });
  }
}

export const monthlyChargeRepository = new MonthlyChargeRepository();
