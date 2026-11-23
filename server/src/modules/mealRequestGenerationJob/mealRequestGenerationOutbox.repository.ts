import { BaseRepository } from "@/common/repo/base.repository.js";
import { MealRequestGenerationOutbox } from "@/modules/mealRequestGenerationJob/mealRequestGenerationOutbox.model.js";

class MealRequestGenerationOutboxRepository extends BaseRepository<MealRequestGenerationOutbox> {
  constructor() {
    super(MealRequestGenerationOutbox);
  }
}

export const mealRequestGenerationOutboxRepository =
  new MealRequestGenerationOutboxRepository();
