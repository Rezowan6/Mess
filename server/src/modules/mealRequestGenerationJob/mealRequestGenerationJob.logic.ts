import {
  IAutoMealPreference,
  IAutoMealRequestBatch,
} from "./mealRequestGenerationJob.interface.js";
import { UniqueConstraintError } from "sequelize";

export const isValidMealQuantity = (value: number | string): boolean => {
  const quantity = Number(value);
  return Number.isFinite(quantity) && quantity >= 0;
};

export const buildAutoMealRequestBatch = ({
  preferences,
  tenantId,
  mealSessionId,
  date,
  calendarDate,
}: {
  preferences: IAutoMealPreference[];
  tenantId: number;
  mealSessionId: number;
  date: Date;
  calendarDate: string;
}): IAutoMealRequestBatch => {
  const requests: IAutoMealRequestBatch["requests"] = [];
  const seenUserIds = new Set<number>();
  let duplicatePreferenceCount = 0;
  let invalidPreferenceCount = 0;

  for (const preference of preferences) {
    const quantities = [
      preference.breakfast,
      preference.lunch,
      preference.dinner,
      preference.guestMeal,
    ];

    if (!quantities.every(isValidMealQuantity)) {
      invalidPreferenceCount++;
      continue;
    }

    if (seenUserIds.has(preference.userId)) {
      duplicatePreferenceCount++;
      continue;
    }

    seenUserIds.add(preference.userId);

    requests.push({
      tenantId,
      mealSessionId,
      userId: preference.userId,
      date,
      calendarDate,
      breakfast: Number(preference.breakfast),
      lunch: Number(preference.lunch),
      dinner: Number(preference.dinner),
      guestMeal: Number(preference.guestMeal),
      status: "pending",
    });
  }

  return {
    requests,
    duplicatePreferenceCount,
    invalidPreferenceCount,
  };
};

export const filterExistingAutoMealRequests = <T extends { userId: number }>(
  requests: T[],
  existingUserIds: Set<number>,
): { requests: T[]; existingCount: number } => {
  const newRequests = requests.filter(
    (request) => !existingUserIds.has(request.userId),
  );

  return {
    requests: newRequests,
    existingCount: requests.length - newRequests.length,
  };
};

export const isMealRequestUniqueConflict = (error: unknown): boolean => {
  if (!(error instanceof UniqueConstraintError)) return false;

  const fieldNames = Object.keys(error.fields).map((field) =>
    field.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`),
  );
  const fieldSet = new Set(fieldNames);
  const isKnownComposite =
    fieldSet.size === 4 &&
    fieldSet.has("tenant_id") &&
    fieldSet.has("meal_session_id") &&
    fieldSet.has("user_id") &&
    (fieldSet.has("calendar_date") || fieldSet.has("date"));
  const message =
    `${error.message} ${error.original?.message ?? ""}`.toLowerCase();
  const isKnownIndex =
    message.includes("meal_requests_calendar_date_unique") ||
    message.includes(
      "meal_requests_tenant_id_meal_session_id_user_id_date_unique",
    );

  return isKnownComposite || isKnownIndex;
};

export const getGenerationRetryDelayMs = (attempt: number): number =>
  Math.min(2 ** attempt * 1_000, 15 * 60 * 1_000);
