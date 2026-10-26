import { PushSubscription, User } from "@/models/index.js";

export const setupPushSubscriptionAssociations = () => {
  User.hasMany(PushSubscription, {
    foreignKey: "userId",
    as: "pushSubscriptions",
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
  });

  PushSubscription.belongsTo(User, {
    foreignKey: "userId",
    as: "user",
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
  });
};
