import { useState } from "react";

import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { showWarningToast } from "@/shared/utils/toast";

import { scheduleNotificationDelete } from "../services/notificationDeleteQueue";
import type { INotification } from "../types/notification.types";
import { useMarkAsRead } from "./useMarkAsRead";

export const useNotificationItem = (notification: INotification) => {
  const { tenantId, mealSessionId } = useCurrentTenantContext();
  const { mutate: markAsRead, isPending: isMarkingAsRead } = useMarkAsRead();
  const [isSchedulingDelete, setIsSchedulingDelete] = useState(false);

  const handleMarkAsRead = () => {
    if (
      notification.isRead ||
      isMarkingAsRead ||
      isSchedulingDelete
    ) {
      return;
    }

    markAsRead(notification.id);
  };

  const handleDelete = async (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    event.stopPropagation();

    if (isSchedulingDelete || isMarkingAsRead) {
      return;
    }

    if (!tenantId || !mealSessionId) {
      showWarningToast(
        "Select an active tenant and meal session before deleting notifications.",
      );
      return;
    }

    setIsSchedulingDelete(true);

    try {
      await scheduleNotificationDelete(notification, {
        tenantId,
        mealSessionId,
      });
    } finally {
      setIsSchedulingDelete(false);
    }
  };

  return {
    handleMarkAsRead,
    handleDelete,
    isMarkingAsRead,
    isDeleting: isSchedulingDelete,
  };
};
