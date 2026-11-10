export const mealSessions = {
  all: (tenantId?: number) => ["meal-sessions", tenantId] as const,

  current: (tenantId?: number) =>
    ["meal-sessions", tenantId, "current"] as const,

  completed: (tenantId?: number) =>
    ["meal-sessions", tenantId, "completed"] as const,
};
