import { useEffect, useState } from "react";
import {
    getGroupedProfileChanges,
    getPendingProfileChangesCount,
    approveAllProfileChanges,
    rejectAllProfileChanges,
    isRequestCancelled
} from "../services/api";
import { useNotification } from "../contexts/NotificationContext";
import "../styles/Corrections.css";

function ProfileChangesPanel({ onClose }) {
    const { showNotification } = useNotification();
    const [groups, setGroups] = useState([]);
    const [loading, setLoading] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const [pendingCount, setPendingCount] = useState(0);
    const [openEmpId, setOpenEmpId] = useState(null); // expanded employee

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        Promise.all([
            getGroupedProfileChanges({ signal: controller.signal }),
            getPendingProfileChangesCount(controller.signal)
        ]).then(([gRes, cRes]) => {
            setGroups(gRes.data || []);
            setPendingCount(cRes.data?.pending || 0);
        }).catch(err => {
            if (!isRequestCancelled(err))
                showNotification("Failed to load requests", "error");
        }).finally(() => setLoading(false));
        return () => controller.abort();
    }, [refreshKey, showNotification]);

    const handleAction = async (empId, action) => {
        try {
            if (action === "APPROVE") {
                await approveAllProfileChanges(empId, "Approved by admin");
                showNotification("Changes approved.", "success");
            } else {
                await rejectAllProfileChanges(empId, "Rejected by admin");
                showNotification("Changes rejected.", "success");
            }
            setRefreshKey(k => k + 1);
        } catch (err) {
            showNotification(
                err.response?.data?.error || "Action failed.",
                "error"
            );
        }
    };

    return (
        <div className="corrections-overlay">
            <div className="corrections-panel">
                <div className="corrections-header">
                    <div>
                        <h2>Profile Change Requests</h2>
                        <p>{pendingCount} pending</p>
                    </div>
                    <button className="corrections-close" onClick={onClose}>×</button>
                </div>

                <div className="corrections-body">
                    {loading ? (
                        <p>Loading...</p>
                    ) : groups.length === 0 ? (
                        <p className="corr-empty">No requests found.</p>
                    ) : (
                        <div className="pcr-groups">
                            {groups.map(g => {
                                const isOpen = openEmpId === g.empId;
                                return (
                                    <div key={g.empId} className="pcr-group">
                                        <div
                                            className="pcr-group-head"
                                            onClick={() =>
                                                setOpenEmpId(isOpen ? null : g.empId)
                                            }
                                        >
                                            <div className="pcr-group-emp">
                                                <strong>{g.employeeName || g.empId}</strong>
                                                <small>{g.empId}</small>
                                            </div>
                                            <span className="pcr-count-pill">
                                                {g.changes?.length || 0} field
                                                {(g.changes?.length || 0) !== 1 ? "s" : ""}
                                            </span>
                                            <div className="pcr-group-actions">
                                                <button
                                                    className="corr-btn corr-btn-approve"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleAction(g.empId, "APPROVE");
                                                    }}
                                                >
                                                    Approve All
                                                </button>
                                                <button
                                                    className="corr-btn corr-btn-reject"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleAction(g.empId, "REJECT");
                                                    }}
                                                >
                                                    Reject All
                                                </button>
                                            </div>
                                            <span className={`pcr-chevron ${isOpen ? "open" : ""}`}>
                                                ▾
                                            </span>
                                        </div>

                                        {isOpen && (
                                            <div className="pcr-fields">
                                                {(g.changes || []).map(r => (
                                                    <div key={r.id} className="pcr-field-row">
                                                        <span className="pcr-field-name">
                                                            {r.fieldName}
                                                        </span>
                                                        <span className="pcr-field-old">
                                                            {r.oldValue || "—"}
                                                        </span>
                                                        <span className="pcr-field-arrow">→</span>
                                                        <span className="pcr-field-new">
                                                            {r.newValue}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default ProfileChangesPanel;