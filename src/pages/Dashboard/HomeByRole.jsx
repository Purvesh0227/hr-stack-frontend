import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardHome from "./DashboardHome";
import { readStorageItem } from "../../utils/storage";
import { ROLES } from "../../utils/roles";
import {
    getOrganizationStats,
    getOrganizations,
    isRequestCancelled
} from "../../services/api";
import { FaBuilding, FaCheckCircle, FaBan, FaFileAlt, FaUsers } from "react-icons/fa";
import "../../styles/systemAdmin.css";
import "../../styles/analytics.css";

/* ---------- chart helpers (same axis logic as AdminAnalytics) ---------- */
const W = 620, H = 230, L = 40, R = 580, T = 20, B = 190;
const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];

function makeAxis(minV, maxV, fromZero) {
    const base = fromZero
        ? 0
        : Math.max(0, minV - Math.max(1, (maxV - minV) * 0.4));
    for (const s of STEPS) {
        const lo = fromZero ? 0 : Math.floor(base / s) * s;
        if (lo + s * 3 >= maxV) return { lo, step: s };
    }
    return { lo: 0, step: STEPS[STEPS.length - 1] };
}

const scaleY = (v, axis) =>
    B - ((v - axis.lo) / (axis.step * 3)) * (B - T);

const ticks = (axis) => [0, 1, 2, 3].map((k) => axis.lo + axis.step * k);

function Grid({ axis }) {
    return (
        <>
            {ticks(axis).map((v) => {
                const y = scaleY(v, axis);
                return (
                    <g key={v}>
                        <line x1={L} y1={y} x2={R} y2={y} className="an-grid" />
                        <text x={L - 10} y={y + 4} textAnchor="end" className="an-axis an-axis-blue">
                            {v}
                        </text>
                    </g>
                );
            })}
        </>
    );
}

/** Bar chart: companies by status (Active / Pending / Suspended / Rejected) */
function CompaniesByStatusChart({ stats }) {
    const labels = ["Active", "Suspended", "Pending approvals", "Rejected"];
    const values = [
        stats?.active ?? 0,
        stats?.suspended ?? 0,
        stats?.pendingApprovals ?? stats?.pending ?? 0,
        stats?.rejected ?? 0
    ];

    const maxV = Math.max(...values, 1);
    const axis = makeAxis(0, maxV, true);
    const step = (R - L) / labels.length;
    const cx = (i) => L + step * (i + 0.5);
    const bw = Math.min(44, step * 0.5);

    return (
        <svg className="an-svg" viewBox={`0 0 ${W} ${H}`} role="img"
             aria-label="Companies by status">
            <Grid axis={axis} />
            {values.map((v, i) => {
                const y = scaleY(v, axis);
                return (
                    <g key={labels[i]}>
                        <rect
                            x={cx(i) - bw / 2}
                            y={y}
                            width={bw}
                            height={Math.max(0, B - y)}
                            rx="5"
                            className={i === 0 ? "an-present" : i === 1 ? "an-absent" : "an-hires"}
                        >
                            <title>{`${labels[i]}: ${v}`}</title>
                        </rect>
                        <text x={cx(i)} y={y - 8} textAnchor="middle" className="an-label an-label-blue">
                            {v}
                        </text>
                        <text x={cx(i)} y={212} textAnchor="middle" className="an-axis">
                            {labels[i]}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}

function Kpi({ icon, tone, label, value, sub }) {
    return (
        <div className="an-card an-kpi">
            <div className={`an-kpi-icon an-tone-${tone}`}>{icon}</div>
            <div className="an-kpi-body">
                <p>{label}</p>
                <h3>{value}</h3>
                <span>{sub}</span>
            </div>
        </div>
    );
}

/* ---------- system admin home ---------- */
function CompaniesHome() {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [recent, setRecent] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        Promise.all([
            getOrganizationStats({ signal: controller.signal }),
            getOrganizations({ page: 0, size: 5, signal: controller.signal })
        ])
            .then(([statsRes, listRes]) => {
                setStats(statsRes.data);
                const content = listRes.data?.content || listRes.data || [];
                setRecent(Array.isArray(content) ? content : []);
            })
            .catch((err) => {
                if (isRequestCancelled(err)) return;
                setError("Could not load the numbers. Please try again.");
            })
            .finally(() => setLoading(false));

        return () => controller.abort();
    }, []);

    const total = stats?.total ?? stats?.totalCompanies ?? 0;
    const active = stats?.active ?? 0;
    const suspended = stats?.suspended ?? 0;
    const documentsPending = stats?.documentsPending ?? stats?.pendingDocuments ?? 0;

    const pendingApprovals =
        stats?.pendingApprovals ??
        stats?.pending ??
        (recent.filter((r) => (r.status || "").toUpperCase() === "PENDING_APPROVAL").length);

    const actionItems = [];
    if (documentsPending > 0) {
        actionItems.push({
            title: `${documentsPending} documents need review`,
            description: "Verify Udyam and Shop Act documents.",
            link: "/organizations",
            tone: "amber"
        });
    }
    if (pendingApprovals > 0) {
        actionItems.push({
            title: `${pendingApprovals} companies awaiting approval`,
            description: "Approve or reject pending self-registrations.",
            link: "/organizations",
            tone: "blue"
        });
    }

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

            {/* KPI row — same card style as the admin analytics */}
            <div className="an-root">
                <div className="an-grid-kpi">
                    <Kpi
                        icon={<FaBuilding />}
                        tone="blue"
                        label="Total companies"
                        value={loading ? "…" : total}
                        sub={`${active} active · ${suspended} suspended`}
                    />
                    <Kpi
                        icon={<FaCheckCircle />}
                        tone="green"
                        label="Active"
                        value={loading ? "…" : active}
                        sub={
                            total > 0
                                ? `${Math.round((active / total) * 100)}% of total`
                                : "No companies yet"
                        }
                    />
                    <Kpi
                        icon={<FaBan />}
                        tone="red"
                        label="Suspended"
                        value={loading ? "…" : suspended}
                        sub={suspended > 0 ? "Access blocked" : "All clear"}
                    />
                    <Kpi
                        icon={<FaFileAlt />}
                        tone="amber"
                        label="Documents pending"
                        value={loading ? "…" : documentsPending}
                        sub={
                            documentsPending > 0
                                ? "Awaiting review"
                                : "All clear"
                        }
                    />
                </div>

                {/* Chart + recent list */}
                <div className="an-grid-2">
                    <div className="an-card">
                        <div className="an-card-head">
                            <div>
                                <h2>Companies by status</h2>
                                <p>Distribution across all companies</p>
                            </div>
                        </div>
                        {loading ? (
                            <div className="an-skel" style={{ height: 260 }} />
                        ) : (
                            <CompaniesByStatusChart stats={{ active, suspended, pendingApprovals, rejected: stats?.rejected ?? 0 }} />
                        )}
                    </div>

                    <div className="an-card">
                        <div className="an-card-head">
                            <h2>Recent companies</h2>
                        </div>
                        {loading ? (
                            <div className="an-skel" style={{ height: 260 }} />
                        ) : recent.length === 0 ? (
                            <p className="an-empty">No companies yet.</p>
                        ) : (
                            <ul className="an-list">
                                {recent.map((c) => {
                                    const status = (c.status || "").toUpperCase();
                                    const meta =
                                        status === "ACTIVE"
                                            ? { label: "Active", cls: "an-pill-ok" }
                                            : status === "SUSPENDED"
                                                ? { label: "Suspended", cls: "an-pill-wait" }
                                                : status === "PENDING_APPROVAL"
                                                    ? { label: "Pending", cls: "an-pill-prog" }
                                                    : status === "REJECTED"
                                                        ? { label: "Rejected", cls: "an-pill-wait" }
                                                        : { label: c.status || "-", cls: "an-pill-prog" };
                                    return (
                                        <li key={c.id} className="an-item">
                                            <div className="an-avatar an-av-0">
                                                {(c.name || "?").charAt(0).toUpperCase()}
                                            </div>
                                            <div className="an-item-info">
                                                <p>{c.name || "-"}</p>
                                                <span>{c.orgCode || "—"} · {c.source || ""}</span>
                                            </div>
                                            <span className={`an-pill ${meta.cls}`}>{meta.label}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                </div>

                {/* Action required — only renders if there's something to do */}
                {actionItems.length > 0 && (
                    <div className="an-grid-2">
                        <div className="an-card">
                            <div className="an-card-head"><h2>Action required</h2></div>
                            <ul className="an-list">
                                {actionItems.map((a, i) => (
                                    <li key={i} className="an-item">
                                        <div className={`an-icon-sq an-tone-${a.tone}`}>
                                            <FaUsers />
                                        </div>
                                        <div className="an-item-info">
                                            <p>{a.title}</p>
                                            <span>{a.description}</span>
                                        </div>
                                        <button className="an-btn" onClick={() => navigate(a.link)}>
                                            Review
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="an-card">
                            <div className="an-card-head"><h2>Quick links</h2></div>
                            <ul className="an-list">
                                <li className="an-item">
                                    <div className="an-icon-sq an-tone-blue"><FaBuilding /></div>
                                    <div className="an-item-info">
                                        <p>All companies</p>
                                        <span>Manage, suspend, activate</span>
                                    </div>
                                    <button className="an-btn" onClick={() => navigate("/organizations")}>
                                        Open
                                    </button>
                                </li>
                                <li className="an-item">
                                    <div className="an-icon-sq an-tone-amber"><FaFileAlt /></div>
                                    <div className="an-item-info">
                                        <p>Pending documents</p>
                                        <span>Verify Udyam & Shop Act</span>
                                    </div>
                                    <button className="an-btn" onClick={() => navigate("/organizations?status=PENDING_APPROVAL")}>
                                        Review
                                    </button>
                                </li>
                            </ul>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function HomeByRole() {
    const role = readStorageItem("role");
    return role === ROLES.SYSTEM_ADMIN ? <CompaniesHome /> : <DashboardHome />;
}

export default HomeByRole;