import { useNavigate } from "react-router-dom";
import "../styles/global.css";
import ThemeToggle from "./ThemeToggle";
import NotificationBell from "./common/NotificationBell";
import ProfileCard from "./ProfileCard";
import GlobalSearch from "./GlobalSearch";
import { readStorageItem } from "../utils/storage";

function Navbar({ role, employee, adminProfile }) {
    const navigate = useNavigate();

    // TASK 080: brand the navbar with the employee's company name.
    // System admin has no company — fall back to HRStack.
    const orgName = (readStorageItem("orgName") || "").trim();
    const brandText =
        role === "SYSTEM_ADMIN" || !orgName
            ? "HRStack"
            : orgName;

    return (
        <header className="navbar">
            <button
                className="navbar-logo"
                onClick={() => navigate("/")}
                type="button"
                title={brandText}
            >
                {brandText}
            </button>

            <GlobalSearch />

            <div className="navbar-actions">
                <ThemeToggle />
                <NotificationBell />
            </div>

            <div className="navbar-right">
                <ProfileCard
                    role={role}
                    employee={employee}
                    adminProfile={adminProfile}
                    placement="navbar"
                />
            </div>
        </header>
    );
}

export default Navbar;