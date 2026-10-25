import { MonthlyCharge, Tenant, User } from "@/models/index.js";

export const setupMonthlyChargeAssociations = () => {
  MonthlyCharge.belongsTo(Tenant, {
    foreignKey: "tenantId",
    as: "tenant",
  });

  Tenant.hasMany(MonthlyCharge, {
    foreignKey: "tenantId",
    as: "monthlyCharges",
  });

  MonthlyCharge.belongsTo(User, {
    foreignKey: "createdBy",
    as: "creator",
  });

  MonthlyCharge.belongsTo(User, {
    foreignKey: "updatedBy",
    as: "updater",
  });
};
