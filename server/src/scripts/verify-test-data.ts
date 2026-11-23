import sequelize from "@/configs/db.js";
import { MealRequest } from "@/modules/mealRequest/mealRequest.model.js";
import { MealRequestApprovalJob } from "@/modules/mealRequestApprovedJob/mealRequestApprovalJob.model.js";

async function verify() {
  await sequelize.authenticate();

  const requests = await MealRequest.findAll({
    where: { tenantId: 53 },
    raw: true,
  });
  console.log("Meal Requests count:", requests.length);
  requests.forEach((r) =>
    console.log(
      " -",
      r.date,
      r.status,
      r.breakfast,
      r.lunch,
      r.dinner,
      r.guestMeal,
    ),
  );

  const jobs = await MealRequestApprovalJob.findAll({ raw: true });
  console.log("Approval Jobs count:", jobs.length);
  jobs.forEach((j) =>
    console.log(
      " -",
      j.id,
      j.status,
      j.fromDate,
      j.toDate,
      j.tenantId,
      j.mealSessionId,
    ),
  );
}

verify()
  .catch(console.error)
  .finally(() => process.exit());
