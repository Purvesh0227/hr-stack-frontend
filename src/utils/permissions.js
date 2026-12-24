import { ROLES } from "./roles";

// Menu keys each role may see. Must match routes.jsx and AdminSidebar.jsx.
export const MENU_BY_ROLE = {
    [ROLES.SYSTEM_ADMIN]: ["dashboard", "organizations", "settings"],
    [ROLES.ADMIN]: [
        "dashboard", "employees", "admins", "attendance","leaves", "announcements",
        "app-releases", "finance", "support-tickets", "settings"
    ],
    [ROLES.EMPLOYEE]: [
        "dashboard", "attendance", "leaves", "announcements", "app-releases",
        "finance", "settings"
    ]
};

export const canSeeMenu = (role, menuKey) =>
    (MENU_BY_ROLE[role] || []).includes(menuKey);