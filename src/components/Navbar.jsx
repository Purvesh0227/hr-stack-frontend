import { useNavigate } from "react-router-dom";
import "../styles/global.css";
import ThemeToggle from "./ThemeToggle";
import NotificationBell from "./common/NotificationBell";
import ProfileCard from "./ProfileCard";
import GlobalSearch from "./GlobalSearch";
import { readStorageItem } from "../utils/storage";
import { useBranding } from "../contexts/BrandingContext";

function Navbar({ role, employee, adminProfile }) {
    const navigate = useNavigate();

    const {branding} = useBranding();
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
                {branding?.logoUrl && (
                    <img src={branding.logoUrl} alt={brandText} className="navbar-logo-img" />
                )}
                <span className="navbar-logo-text">{brandText}</span>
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