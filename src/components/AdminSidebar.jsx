import { MdDashboard } from "react-icons/md";
import { FaUserShield, FaBuilding } from "react-icons/fa";
import { FaUsers } from "react-icons/fa6";
import { IoSettingsSharp } from "react-icons/io5";
import { FaCalendarCheck } from "react-icons/fa6";
import { MdAccountBalanceWallet } from "react-icons/md";
import { HiOutlineMenu, HiOutlineX } from "react-icons/hi";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/global.css";
import { FiBell, FiSmartphone, FiLifeBuoy } from "react-icons/fi";
import { clearStorage } from "../utils/storage";
import { ROLES } from "../utils/roles";
import { canSeeMenu } from "../utils/permissions";
import ProfileCard from "./ProfileCard";
import { FaRegCalendarAlt } from "react-icons/fa";


const ROLE_TITLE = {
    [ROLES.SYSTEM_ADMIN]: "System Admin",
    [ROLES.ADMIN]: "Admin Dashboard",
    [ROLES.EMPLOYEE]: "Employee Dashboard"
};

function AdminSidebar({ role, employee, adminProfile }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [isOpen, setIsOpen] = useState(false); // mobile drawer state


    const getActiveMenu = () => {
        const path = location.pathname;

        if (path === "/") return "dashboard";
        if (path.startsWith("/employees")) return "employees";
        if (path.startsWith("/admins")) return "admins";
        if (path.startsWith("/organizations")) return "organizations";
        if (path.startsWith("/attendance")) return "attendance";
        if (path.startsWith("/announcements")) return "announcements";

        if (path.startsWith("/finance")) return "finance";
        if (path.startsWith("/settings")) return "settings";
        if (path.startsWith("/app-releases")) return "app-releases";
        if (path.startsWith("/support-tickets")) return "support-tickets";
        if (path.startsWith("/leaves")) return "leaves";

        return "dashboard";
    };

    const activeMenu = getActiveMenu();

    // closes the drawer after picking a page on mobile
    const go = (path) => {
        navigate(path);
        setIsOpen(false);
    };

    return (
        <>
            {/* hamburger, shown only on mobile via CSS */}
            <button
                className="sidebar-mobile-toggle"
                onClick={() => setIsOpen(true)}
                aria-label="Open menu"
            >
                <HiOutlineMenu size={22} />
            </button>

            {/* dims the page behind the drawer on mobile */}
            {isOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setIsOpen(false)}
                />
            )}

            <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
                <div>
                    <div className="logo-section">
                        <div>
                            <p>{ROLE_TITLE[role] || "Dashboard"}</p>
                        </div>

                        {/* close button, shown only on mobile via CSS */}
                        <button
                            className="sidebar-mobile-close"
                            onClick={() => setIsOpen(false)}
                            aria-label="Close menu"
                        >
                            <HiOutlineX size={18} />
                        </button>
                    </div>

                    <nav className="sidebar-menu">
                        {canSeeMenu(role, "dashboard") && (
                            <button
                                className={activeMenu === "dashboard" ? "active" : ""}
                                onClick={() => go("/")}
                            >
                                <MdDashboard className="icon" />
                                <span>Dashboard</span>
                            </button>
                        )}

                        {canSeeMenu(role, "organizations") && (
                            <button
                                className={activeMenu === "organizations" ? "active" : ""}
                                onClick={() => go("/organizations")}
                            >
                                <FaBuilding className="icon" />
                                <span>Companies</span>
                            </button>
                        )}

                        {canSeeMenu(role, "employees") && (
                            <button
                                className={activeMenu === "employees" ? "active" : ""}
                                onClick={() => go("/employees")}
                            >
                                <FaUsers className="icon" />
                                <span>Employees</span>
                            </button>
                        )}

                        {canSeeMenu(role, "admins") && (
                            <button
                                className={activeMenu === "admins" ? "active" : ""}
                                onClick={() => go("/admins")}
                            >
                                <FaUserShield className="icon" />
                                <span>Admins</span>
                            </button>
                        )}

                        {canSeeMenu(role, "support-tickets") && (
                            <button
                                className={activeMenu === "support-tickets" ? "active" : ""}
                                onClick={() => go("/support-tickets")}
                            >
                                <FiLifeBuoy className="icon" />
                                <span>Support Tickets</span>
                            </button>
                        )}

                        

                        {canSeeMenu(role, "attendance") && (
                            <button
                                className={activeMenu === "attendance" ? "active" : ""}
                                onClick={() => go("/attendance")}
                            >
                                <FaCalendarCheck className="icon" />
                                <span>Attendance</span>
                            </button>
                        )}

                        {canSeeMenu(role, "leaves") && (
                            <button
                                className={activeMenu === "leaves" ? "active" : ""}
                                onClick={() => go("/leaves")}
                            >
                                <FaRegCalendarAlt className="icon" />
                                <span>Leaves</span>
                            </button>
                        )}

                        {canSeeMenu(role, "announcements") && (
                            <button
                                className={activeMenu === "announcements" ? "active" : ""}
                                onClick={() => go("/announcements")}
                            >
                                <FiBell className="icon" />
                                <span>Announcements</span>
                            </button>
                        )}

                        {canSeeMenu(role, "app-releases") && (
                            <button
                                className={activeMenu === "app-releases" ? "active" : ""}
                                onClick={() => go("/app-releases")}
                            >
                                <FiSmartphone className="icon" />
                                <span>App Releases</span>
                            </button>
                        )}

                        {canSeeMenu(role, "finance") && (
                            <button
                                className={activeMenu === "finance" ? "active" : ""}
                                onClick={() => go("/finance")}
                            >
                                <MdAccountBalanceWallet className="icon" />
                                <span>Finance</span>
                            </button>
                        )}

                        {canSeeMenu(role, "settings") && (
                            <button
                                className={activeMenu === "settings" ? "active" : ""}
                                onClick={() => go("/settings")}
                            >
                                <IoSettingsSharp className="icon" />
                                <span>Settings</span>
                            </button>
                        )}
                    </nav>
                </div>
                <div className="sidebar-profile-section">
                    <ProfileCard
                        role={role}
                        employee={employee}
                        adminProfile={adminProfile}
                        placement="sidebar"
                    />
                </div>
            </aside>
        </>
    );
}

export default AdminSidebar;