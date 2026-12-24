import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
    getMyLeaveBalances, getMyLeaves, applyLeave,
    getLeaveRequests, approveLeave, rejectLeave,
    getLeaveCalendar, isRequestCancelled
} from "../../services/api";
import { useNotification } from "../../contexts/NotificationContext";
import "../../styles/Leaves.css";

const LEAVE_TYPES = ["CASUAL", "SICK", "EARNED", "UNPAID"];
const MONTHS = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];

function LeavesContent() {
    const { role } = useOutletContext();
    const navigate = useNavigate();
    const { showNotification } = useNotification();
    const isAdmin = role === "ADMIN";

    const [adminTab, setAdminTab] = useState("REQUESTS"); // REQUESTS | CALENDAR

    // Employee
    const [balances, setBalances] = useState([]);
    const [mine, setMine] = useState([]);
    const [leaveType, setLeaveType] = useState("CASUAL");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [reason, setReason] = useState("");
    const [submitting, setSubmitting] = useState(false);

    // Admin
    const [requests, setRequests] = useState([]);
    const [statusFilter, setStatusFilter] = useState("PENDING");
    const [calendar, setCalendar] = useState([]);
    const [calYear, setCalYear] = useState(new Date().getFullYear());
    const [calMonth, setCalMonth] = useState(new Date().getMonth() + 1);
    const [loading, setLoading] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        if (isAdmin) {
            const controller = new AbortController();
            setLoading(true);

            const reqPromise = adminTab === "REQUESTS"
                ? getLeaveRequests({ status: statusFilter, page: 0, size: 50, signal: controller.signal })
                : Promise.resolve({ data: { content: [] } });

            const calPromise = adminTab === "CALENDAR"
                ? getLeaveCalendar(calYear, calMonth, controller.signal)
                : Promise.resolve({ data: [] });

            Promise.all([reqPromise, calPromise])
                .then(([listRes, calRes]) => {
                    setRequests(listRes.data?.content || []);
                    setCalendar(calRes.data || []);
                })
                .catch((err) => {
                    if (!isRequestCancelled(err))
                        showNotification("Unable to load leaves", "error");
                })
                .finally(() => setLoading(false));

            return () => controller.abort();
        }

        const controller = new AbortController();
        Promise.all([
            getMyLeaveBalances(controller.signal),
            getMyLeaves(controller.signal)
        ]).then(([bRes, mRes]) => {
            setBalances(bRes.data || []);
            setMine(mRes.data || []);
        }).catch((err) => {
            if (!isRequestCancelled(err))
                showNotification("Unable to load leaves", "error");
        });
        return () => controller.abort();
    }, [isAdmin, adminTab, statusFilter, calYear, calMonth, refreshKey, showNotification]);

    const handleApply = async () => {
        if (!fromDate || !toDate) return showNotification("Please select both dates.", "error");
        if (!reason.trim()) return showNotification("Please enter a reason.", "error");
        setSubmitting(true);
        try {
            await applyLeave({ leaveType, fromDate, toDate, reason: reason.trim() });
            showNotification("Leave request submitted.", "success");
            setFromDate(""); setToDate(""); setReason("");
            setRefreshKey((k) => k + 1);
        } catch (err) {
            showNotification(err.response?.data?.error || "Unable to submit", "error");
        } finally {
            setSubmitting(false);
        }
    };

    const handleAction = async (id, action) => {
        try {
            if (action === "APPROVE") {
                await approveLeave(id, "");
                showNotification("Leave approved.", "success");
            } else {
                await rejectLeave(id, "");
                showNotification("Leave rejected.", "success");
            }
            setRefreshKey((k) => k + 1);
        } catch (err) {
            showNotification(err.response?.data?.error || "Action failed.", "error");
        }
    };

    return (
        <div className="leaves-page">
            <div className="leaves-header">
                <div>
                    <p className="dashboard-eyebrow">
                        {isAdmin ? "Admin Dashboard" : "Employee Dashboard"}
                    </p>
                    <h1>Leaves</h1>
                    <p className="leaves-subtitle">
                        {isAdmin
                            ? "Review leave requests and view the leave calendar."
                            : "Apply for leave and check your balances."}
                    </p>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        className="primary-btn leaves-holidays-btn"
                        onClick={() => navigate("/holidays")}
                    >
                        Manage Holidays
                    </button>
                )}
            </div>

            {/* ================= EMPLOYEE VIEW ================= */}
            {!isAdmin && (
                <>
                    <div className="leave-balances-grid">
                        {balances.map((b) => (
                            <div key={b.leaveType} className="leave-balance-card">
                                <span className="lb-type">{b.leaveTypeName}</span>
                                <strong className="lb-remaining">{b.paid ? b.remaining : "∞"}</strong>
                                <span className="lb-sub">
                                    {b.paid ? `${b.used} used / ${b.allocated} total` : "No cap"}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="leaves-card">
                        <h2>Apply for Leave</h2>
                        <div className="leave-form-grid">
                            <label>
                                Type
                                <select value={leaveType} onChange={(e) => setLeaveType(e.target.value)}>
                                    {LEAVE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </label>
                            <label>
                                From
                                <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                            </label>
                            <label>
                                To
                                <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
                            </label>
                        </div>
                        <label className="leave-reason">
                            Reason
                            <textarea rows={2} value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} />
                        </label>
                        <div className="leave-form-actions">
                            <button className="profile-save-btn" onClick={handleApply} disabled={submitting}>
                                {submitting ? "Submitting..." : "Apply"}
                            </button>
                        </div>
                    </div>

                    <div className="leaves-card">
                        <h2>My Leaves</h2>
                        {mine.length === 0 ? (
                            <p className="leaves-empty">No leaves yet.</p>
                        ) : (
                            <table className="employee-table">
                                <thead>
                                    <tr><th>Type</th><th>Dates</th><th>Days</th><th>Status</th><th>Note</th></tr>
                                </thead>
                                <tbody>
                                    {mine.map((r) => (
                                        <tr key={r.id}>
                                            <td>{r.leaveType}</td>
                                            <td>{r.fromDate} → {r.toDate}</td>
                                            <td>{r.days}</td>
                                            <td><span className={`leave-pill leave-pill-${r.status.toLowerCase()}`}>{r.status}</span></td>
                                            <td>{r.adminNote || "-"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </>
            )}

            {/* ================= ADMIN VIEW ================= */}
            {isAdmin && (
                <>
                    <div className="leaves-tabs" role="tablist">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={adminTab === "REQUESTS"}
                            className={`leaves-tab ${adminTab === "REQUESTS" ? "active" : ""}`}
                            onClick={() => setAdminTab("REQUESTS")}
                        >
                            Leave Requests
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={adminTab === "CALENDAR"}
                            className={`leaves-tab ${adminTab === "CALENDAR" ? "active" : ""}`}
                            onClick={() => setAdminTab("CALENDAR")}
                        >
                            Leave Calendar
                        </button>
                    </div>

                    {/* Requests tab */}
                    {adminTab === "REQUESTS" && (
                        <div className="leaves-tab-panel">
                            <div className="leaves-toolbar">
                                <span className="leaves-toolbar-count">
                                    {requests.length} request{requests.length !== 1 ? "s" : ""}
                                </span>
                                <select
                                    className="leaves-toolbar-select"
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                >
                                    <option value="PENDING">Pending</option>
                                    <option value="APPROVED">Approved</option>
                                    <option value="REJECTED">Rejected</option>
                                    <option value="">All</option>
                                </select>
                            </div>

                            {loading ? (
                                <p className="leaves-empty">Loading...</p>
                            ) : requests.length === 0 ? (
                                <div className="leaves-empty-block">
                                    <strong>No leave requests</strong>
                                    <span>Requests from employees will appear here.</span>
                                </div>
                            ) : (
                                <div className="leaves-list">
                                    {requests.map((r) => (
                                        <div key={r.id} className="leave-row">
                                            <div className="leave-row-main">
                                                <div className="leave-row-emp">
                                                    <strong>{r.employeeName}</strong>
                                                    <small>{r.empId}</small>
                                                </div>
                                                <span className="leave-row-type">{r.leaveType}</span>
                                                <span className="leave-row-dates">
                                                    {r.fromDate} → {r.toDate}
                                                    <em> · {r.days} day{r.days !== 1 ? "s" : ""}</em>
                                                </span>
                                            </div>
                                            <div className="leave-row-reason">{r.reason}</div>
                                            <div className="leave-row-actions">
                                                {r.status === "PENDING" ? (
                                                    <>
                                                        <button
                                                            className="corr-btn corr-btn-approve"
                                                            onClick={() => handleAction(r.id, "APPROVE")}
                                                        >
                                                            Approve
                                                        </button>
                                                        <button
                                                            className="corr-btn corr-btn-reject"
                                                            onClick={() => handleAction(r.id, "REJECT")}
                                                        >
                                                            Reject
                                                        </button>
                                                    </>
                                                ) : (
                                                    <span className={`leave-pill leave-pill-${r.status.toLowerCase()}`}>
                                                        {r.status}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Calendar tab */}
                    {adminTab === "CALENDAR" && (
                        <div className="leaves-tab-panel">
                            <div className="leaves-toolbar">
                                <span className="leaves-toolbar-count">
                                    {calendar.length} approved leave{calendar.length !== 1 ? "s" : ""}
                                </span>
                                <div className="calendar-controls">
                                    <select
                                        className="leaves-toolbar-select"
                                        value={calMonth}
                                        onChange={(e) => setCalMonth(Number(e.target.value))}
                                    >
                                        {MONTHS.map((m, i) => (
                                            <option key={m} value={i + 1}>{m}</option>
                                        ))}
                                    </select>
                                    <select
                                        className="leaves-toolbar-select"
                                        value={calYear}
                                        onChange={(e) => setCalYear(Number(e.target.value))}
                                    >
                                        {[new Date().getFullYear(), new Date().getFullYear() - 1].map(y => (
                                            <option key={y} value={y}>{y}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {loading ? (
                                <p className="leaves-empty">Loading...</p>
                            ) : calendar.length === 0 ? (
                                <div className="leaves-empty-block">
                                    <strong>No approved leaves</strong>
                                    <span>Approved leaves for this month will appear here.</span>
                                </div>
                            ) : (
                                <div className="leaves-cal-list">
                                    {calendar.map((c, i) => (
                                        <div key={i} className="leave-cal-row">
                                            <div className="leave-cal-avatar">
                                                {(c.employeeName || "?").charAt(0).toUpperCase()}
                                            </div>
                                            <div className="leave-cal-info">
                                                <strong>{c.employeeName}</strong>
                                                <span>{c.empId}</span>
                                            </div>
                                            <span className="leave-row-type">{c.leaveType}</span>
                                            <span className="leave-cal-dates">
                                                {c.fromDate} → {c.toDate}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export default function LeavesPage() {
    return <LeavesContent />;
}