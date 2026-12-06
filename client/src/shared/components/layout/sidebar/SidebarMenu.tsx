import { getSidebarItems } from "./sidebar.config";

import { useRBAC } from "@/shared/hooks/useRBAC";
import { useSidebarStore } from "@/store/sidebar.store";

import { NavLink, useLocation } from "react-router-dom";
import { DesktopMoreMenu } from "./DesktopMoreMenu";

import { useMealSessionStatus } from "@/shared/hooks/useMealSessionStatus";
import { Timeline, TimelineItem } from "../../ui/Timeline";

export const SidebarMenu = () => {
  const location = useLocation();
  const { can } = useRBAC();
  const { isClosed } = useMealSessionStatus();

  const close = useSidebarStore((state) => state.close);

  const sidebarItems = getSidebarItems(isClosed);

  const menus = sidebarItems.filter((item) => {
    if (item.desktop !== "primary") return false;

    if (item.permission && !can(item.permission)) return false;

    const visibility = item.sessionVisibility ?? "always";

    if (visibility === "open" && isClosed) return false;
    if (visibility === "closed" && !isClosed) return false;

    return true;
  });

  const activeIndex = menus.findIndex(
    (item) =>
      location.pathname === item.path ||
      location.pathname.startsWith(`${item.path}/`),
  );

  return (
    <nav className="p-3">
      <ul className="space-y-3">
        <Timeline className="space-y-3">
          {menus.map((item, index) => {
            const isCompleted = activeIndex !== -1 && index <= activeIndex;
            const isActive = index === activeIndex;

            return (
              <TimelineItem
                key={item.path}
                tone={isCompleted ? (item.tone ?? "primary") : "muted"}
                dotClassName={isCompleted ? undefined : "hidden"}
                className="pl-6"
              >
                <NavLink
                  to={item.path}
                  onClick={close}
                  className={`flex items-center rounded-theme-md px-3 py-2 transition-all duration-200 ${
                    isActive
                      ? "bg-theme-sidebar-active text-theme-sidebar-text-active font-semibold"
                      : "text-theme-sidebar-text hover:bg-theme-sidebar-hover"
                  }`}
                >
                  <span>{item.title}</span>
                </NavLink>
              </TimelineItem>
            );
          })}
        </Timeline>

        {/* Desktop More Menu */}
        <DesktopMoreMenu />
      </ul>
    </nav>
  );
};
