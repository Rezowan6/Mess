export const monthlyCharges = {
  all: (tenantId?: number) => ["monthly-charges", tenantId] as const,
};
