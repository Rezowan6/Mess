import { Bell } from "lucide-react";

import { PushNotificationSettings } from "@/modules/notification/components/PushNotificationSettings";
import { SettingsCard } from "@/modules/settings/components/SettingsCard";

export const NotificationSettings = () => (
  <SettingsCard
    title="Notifications"
    description="Choose how you receive updates from your mess."
    icon={<Bell size={22} />}
  >
    <PushNotificationSettings variant="card" />
  </SettingsCard>
);
