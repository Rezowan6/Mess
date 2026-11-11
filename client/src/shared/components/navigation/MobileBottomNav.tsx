import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";

import { useRBAC } from "@/shared/hooks/useRBAC";

import { getSidebarItems } from "../layout/sidebar/sidebar.config";
import { MobileBottomNavBar } from "./MobileBottomNavBar";
import { MobileMoreMenu } from "./MobileMoreMenu";
import { useMealSessionStatus } from "@/shared/hooks/useMealSessionStatus";
import { ROUTES } from "@/shared/constants/routes";

export const MobileBottomNav = () => {
  const { can } = useRBAC();

  const location = useLocation();

  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const { isClosed, isStatusKnown } = useMealSessionStatus();

  const sidebarItems = getSidebarItems(isClosed);

  /**
   * Permission filtered menu
   */
  const accessibleMenus = useMemo(() => {
    return sidebarItems.filter((item) => {
      if (item.permission && !can(item.permission)) return false;

      const isSessionRestrictedMenu =
        item.path === ROUTES.PREFERENCE || item.path === ROUTES.MEAL_PLANNING;

      if (isClosed && isSessionRestrictedMenu) {
        return false;
      }

      const isSettlementMenu =
        item.path === ROUTES.SETTLEMENT ||
        item.path === ROUTES.SETTLEMENT_CONFIRMATION;

      if (isSettlementMenu) {
        return isStatusKnown && isClosed;
      }

      return true;
    });
  }, [can, isClosed, isStatusKnown]);

  /**
   * Primary bottom navigation
   */
  const primaryMenus = accessibleMenus.filter(
    (item) => item.mobile === "primary",
  );

  /**
   * More menu
   */
  const moreMenus = accessibleMenus.filter((item) => item.mobile === "more");

  /**
   * Check whether current route belongs to More menu
   */
  const isMoreActive = moreMenus.some(
    (item) => location.pathname === item.path,
  );

  /**
   * Close More menu after route change
   */
  useEffect(() => {
    setIsMoreOpen(false);
  }, [location.pathname]);

  return (
    <>
      <MobileBottomNavBar
        menus={primaryMenus}
        moreMenus={moreMenus}
        isMoreActive={isMoreActive}
        isMoreOpen={isMoreOpen}
        onMoreClick={() => setIsMoreOpen((prev) => !prev)}
      />

      <MobileMoreMenu
        menus={moreMenus}
        isOpen={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
      />
    </>
  );
};
