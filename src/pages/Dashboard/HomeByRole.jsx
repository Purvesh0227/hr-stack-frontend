import { useEffect, useState } from "react";
import DashboardHome from "./DashboardHome";
import { readStorageItem } from "../../utils/storage";
import { ROLES } from "../../utils/roles";
import { getOrganizationStats, isRequestCancelled } from "../../services/api";
import "../../styles/systemAdmin.css";

const CARDS = [
    { key: "total", label: "Total Companies" },
    { key: "active", label: "Active" },
    { key: "suspended", label: "Suspended" },
    { key: "documentsPending", label: "Documents Pending" }
];

// System admin home: company numbers. Everyone else gets the normal home.
function CompaniesHome() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        getOrganizationStats({ signal: controller.signal })
            .then(({ data }) => setStats(data))
            .catch((err) => {
                if (isRequestCancelled(err)) return;
                setError("Could not load the numbers. Please try again.");
            })
            .finally(() => setLoading(false));

        return () => controller.abort();
    }, []);

    return (
        <div className="home-page">
            <div className="dashboard-header">
                <div>
                    <p className="dashboard-eyebrow">System Admin</p>
                    <h1>Dashboard</h1>
                    <p className="dashboard-subtitle">Overview of all companies.</p>
                </div>
            </div>

            {error && <p className="sa-error" role="alert">{error}</p>}

            <div className="sa-cards">
                {CARDS.map((card) => (
                    <div className="sa-card" key={card.key}>
                        <span className="sa-muted">{card.label}</span>
                        {loading ? (
                            <span className="sa-skeleton" aria-hidden="true" />
                        ) : (
                            <strong className="sa-card-number">{stats?.[card.key] ?? 0}</strong>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}

function HomeByRole() {
    const role = readStorageItem("role");
    return role === ROLES.SYSTEM_ADMIN ? <CompaniesHome /> : <DashboardHome />;
}

export default HomeByRole;