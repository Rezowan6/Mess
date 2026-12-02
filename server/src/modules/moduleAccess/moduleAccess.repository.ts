import { BaseRepository } from "@/common/repo/base.repository.js";

import { ModuleAccessConfig } from "./moduleAccess.model.js";

class ModuleAccessRepository extends BaseRepository<ModuleAccessConfig> {
  constructor() {
    super(ModuleAccessConfig);
  }

  async findByModuleKey(moduleKey: string) {
    return this.findOne({
      moduleKey,
    });
  }

  async findActiveByModuleKey(moduleKey: string) {
    return this.findOne({
      moduleKey,
      isActive: true,
    });
  }

  async findAllActive() {
    return this.findAll({
      where: {
        isActive: true,
      },
      order: [["displayName", "ASC"]],
    });
  }
}

export const moduleAccessRepository = new ModuleAccessRepository();
