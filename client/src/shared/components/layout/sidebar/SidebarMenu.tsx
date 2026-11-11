import { getSidebarItems } from "./sidebar.config";

import { useRBAC } from "@/shared/hooks/useRBAC";
import { useSidebarStore } from "@/store/sidebar.store";

import { NavLink } from "react-router-dom";
import { DesktopMoreMenu } from "./DesktopMoreMenu";

import { ROUTES } from "@/shared/constants/routes";
import { useMealSessionStatus } from "@/shared/hooks/useMealSessionStatus";

export const SidebarMenu = () => {
  const { can } = useRBAC();
  const { isClosed } = useMealSessionStatus();

  const close = useSidebarStore((state) => state.close);

  const sidebarItems = getSidebarItems(isClosed);

  const menus = sidebarItems.filter((item) => {
    if (item.desktop !== "primary") return false;

    if (item.permission && !can(item.permission)) return false;

    const isSessionRestrictedMenu =
      item.path === ROUTES.PREFERENCE || item.path === ROUTES.MEAL_PLANNING;

    if (isClosed && isSessionRestrictedMenu) return false;

    return true;
  });

  return (
    <nav className="p-3">
      <ul className="space-y-3">
        {menus.map((item) => {
          const Icon = item.icon;

          return (
            <li key={item.path}>
              <NavLink
                onClick={close}
                to={item.path}
                className={({ isActive }) => `flex items-center gap-3
                  rounded-theme-md px-4 py-2
                  transition-all duration-200 ${
                    isActive
                      ? "bg-theme-sidebar-active text-theme-sidebar-text-active"
                      : "text-theme-sidebar-text hover:bg-theme-sidebar-hover"
                  }`}
              >
                <Icon size={18} />
                <span>{item.title}</span>
              </NavLink>
            </li>
          );
        })}

        {/* Desktop More Menu */}
        <DesktopMoreMenu />
      </ul>
    </nav>
  );
};
