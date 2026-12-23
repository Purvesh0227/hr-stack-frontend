import { useEffect, useState } from "react";
import {
    createCorrectionRequest,
    getMyCorrectionRequests,
    getCorrectionRequests,
    getCorrectionPendingCount,
    approveCorrectionRequest,
    rejectCorrectionRequest,
    getCorrectionUploadUrl,
    uploadCorrectionProof,
    isRequestCancelled
} from "../services/api";
import { useNotification } from "../contexts/NotificationContext";
import "../styles/Corrections.css";

const getErrorMessage = (error, fallback) =>
    error.response?.data?.error ||
    error.response?.data?.message ||
    (typeof error.response?.data === "string" ? error.response.data : null) ||
    fallback;

export default function CorrectionsPanel({ role, onClose }) {
    const { showNotification } = useNotification();
    const isAdmin = role === "ADMIN";

    // ------- admin state -------
    const [list, setList] = useState([]);
    const [statusFilter, setStatusFilter] = useState("PENDING");
    const [search, setSearch] = useState("");
    const [pendingCount, setPendingCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    // ------- employee state -------
    const [mine, setMine] = useState([]);
    const [loadingMine, setLoadingMine] = useState(false);

    // ------- employee submit form -------
    const [date, setDate] = useState("");
    const [requestedStatus, setRequestedStatus] = useState("PRESENT");
    const [reason, setReason] = useState("");
    const [proofFile, setProofFile] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // ------- admin review modal -------
    const [reviewItem, setReviewItem] = useState(null);
    const [reviewAction, setReviewAction] = useState(null); // APPROVE | REJECT
    const [adminNote, setAdminNote] = useState("");
    const [reviewing, setReviewing] = useState(false);

    useEffect(() => {
        if (!isAdmin) return;
        const controller = new AbortController();

        const load = async () => {
            try {
                setLoading(true);
                const [listRes, countRes] = await Promise.all([
                    getCorrectionRequests({
                        status: statusFilter,
                        search: search.trim(),
                        page: 0,
                        size: 50,
                        signal: controller.signal
                    }),
                    getCorrectionPendingCount(controller.signal)
                ]);
                setList(listRes.data.content || []);
                setPendingCount(countRes.data.pending || 0);
            } catch (err) {
                if (isRequestCancelled(err)) return;
                showNotification(
                    getErrorMessage(err, "Unable to load corrections"),
                    "error"
                );
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        load();
        return () => controller.abort();
    }, [isAdmin, statusFilter, search, refreshKey, showNotification]);

    useEffect(() => {
        if (isAdmin) return;
        const controller = new AbortController();
        setLoadingMine(true);

        getMyCorrectionRequests(controller.signal)
            .then((res) => setMine(res.data || []))
            .catch((err) => {
                if (isRequestCancelled(err)) return;
                showNotification(
                    getErrorMessage(err, "Unable to load your requests"),
                    "error"
                );
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoadingMine(false);
            });

        return () => controller.abort();
    }, [isAdmin, refreshKey, showNotification]);

    const resetForm = () => {
        setDate("");
        setRequestedStatus("PRESENT");
        setReason("");
        setProofFile(null);
    };

    const handleSubmit = async () => {
        if (!date) return showNotification("Please pick a date.", "error");
        if (!reason.trim()) return showNotification("Please enter a reason.", "error");

        setSubmitting(true);
        try {
            let proofObjectKey = null;

            if (proofFile) {
                const { data } = await getCorrectionUploadUrl(
                    proofFile.name,
                    proofFile.type || "application/octet-stream"
                );
                await uploadCorrectionProof(data.uploadUrl, proofFile);
                proofObjectKey = proofFile.name;
            }

            await createCorrectionRequest({
                attendanceDate: date,
                requestedStatus,
                reason: reason.trim(),
                proofObjectKey
            });

            showNotification("Correction request submitted.", "success");
            resetForm();
            setRefreshKey((k) => k + 1);
        } catch (err) {
            showNotification(
                getErrorMessage(err, "Unable to submit request"),
                "error"
            );
        } finally {
            setSubmitting(false);
        }
    };

    const openReview = (item, action) => {
        setReviewItem(item);
        setReviewAction(action);
        setAdminNote("");
    };

    const closeReview = () => {
        if (reviewing) return;
        setReviewItem(null);
        setReviewAction(null);
        setAdminNote("");
    };

    const confirmReview = async () => {
        if (!reviewItem || !reviewAction) return;
        setReviewing(true);
        try {
            if (reviewAction === "APPROVE") {
                await approveCorrectionRequest(reviewItem.id, adminNote.trim());
                showNotification("Correction approved.", "success");
            } else {
                await rejectCorrectionRequest(reviewItem.id, adminNote.trim());
                showNotification("Correction rejected.", "success");
            }
            setReviewItem(null);
            setReviewAction(null);
            setAdminNote("");
            setRefreshKey((k) => k + 1);
        } catch (err) {
            showNotification(
                getErrorMessage(err, "Unable to update correction"),
                "error"
            );
        } finally {
            setReviewing(false);
        }
    };

    return (
        <div className="corrections-overlay">
            <div className="corrections-panel">

                <div className="corrections-header">
                    <div className="corrections-header-left">
                        <h2>{isAdmin ? "Attendance Corrections" : "Request Correction"}</h2>
                        {isAdmin && pendingCount > 0 && (
                            <span className="corrections-pending-badge">
                                {pendingCount} pending
                            </span>
                        )}
                    </div>
                    <button className="corrections-close" onClick={onClose} aria-label="Close">
                        ×
                    </button>
                </div>

                {!isAdmin && (
                    <div className="corrections-body">
                        <div className="corrections-grid">
                            {/* ---- Form ---- */}
                            <div>
                                <h3 className="corrections-section-title">Submit a Request</h3>
                                <div className="corrections-form">
                                    <div className="field">
                                        <label>Date</label>
                                        <input
                                            type="date"
                                            value={date}
                                            max={new Date().toISOString().split("T")[0]}
                                            onChange={(e) => setDate(e.target.value)}
                                        />
                                    </div>

                                    <div className="field">
                                        <label>Requested Status</label>
                                        <select
                                            value={requestedStatus}
                                            onChange={(e) => setRequestedStatus(e.target.value)}
                                        >
                                            <option value="PRESENT">PRESENT</option>
                                            <option value="ABSENT">ABSENT</option>
                                        </select>
                                    </div>

                                    <div className="field">
                                        <label>Reason</label>
                                        <textarea
                                            rows={3}
                                            value={reason}
                                            maxLength={1000}
                                            placeholder="Why is the record incorrect?"
                                            onChange={(e) => setReason(e.target.value)}
                                        />
                                    </div>

                                    <div className="field">
                                        <label>Proof (optional)</label>
                                        <label className="corrections-file-upload">
                                            <input
                                                type="file"
                                                onChange={(e) =>
                                                    setProofFile(e.target.files?.[0] || null)
                                                }
                                            />
                                            <span className={`corrections-file-label ${proofFile ? "selected" : ""}`}>
                                                {proofFile ? proofFile.name : "Click to upload a file"}
                                            </span>
                                        </label>
                                    </div>

                                    <button
                                        className="corrections-submit-btn"
                                        onClick={handleSubmit}
                                        disabled={submitting}
                                    >
                                        {submitting ? "Submitting..." : "Submit Request"}
                                    </button>
                                </div>
                            </div>

                            {/* ---- My Requests ---- */}
                            <div className="corrections-list">
                                <h3 className="corrections-section-title">My Requests</h3>
                                {loadingMine ? (
                                    <p className="corr-empty">Loading...</p>
                                ) : mine.length === 0 ? (
                                    <p className="corr-empty">No correction requests yet.</p>
                                ) : (
                                    <ul>
                                        {mine.map((r) => (
                                            <li key={r.id} className="corr-item">
                                                <div className="corr-item-head">
                                                    <span className="corr-item-date">{r.attendanceDate}</span>
                                                    <span className={`corr-pill corr-pill-${r.status.toLowerCase()}`}>
                                                        {r.status}
                                                    </span>
                                                </div>
                                                <div className="corr-item-status-flow">
                                                    {r.currentStatus} → {r.requestedStatus}
                                                </div>
                                                <div className="corr-item-reason">{r.reason}</div>
                                                {r.adminNote && (
                                                    <div className="corr-note">
                                                        Admin: {r.adminNote}
                                                    </div>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {isAdmin && (
                    <div className="corrections-body">
                        <div className="corrections-filters">
                            <input
                                type="text"
                                placeholder="Search employee or reason..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                            <select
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
                            <p className="corr-empty">Loading...</p>
                        ) : list.length === 0 ? (
                            <p className="corr-empty">No corrections found.</p>
                        ) : (
                            <table className="employee-table">
                                <thead>
                                    <tr>
                                        <th>Employee</th>
                                        <th>Date</th>
                                        <th>Current → Requested</th>
                                        <th>Reason</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {list.map((r) => (
                                        <tr key={r.id}>
                                            <td>
                                                <strong>{r.employeeName}</strong>
                                                <br />
                                                <small>{r.empId}</small>
                                            </td>
                                            <td>{r.attendanceDate}</td>
                                            <td>
                                                {r.currentStatus} → {r.requestedStatus}
                                            </td>
                                            <td>{r.reason}</td>
                                            <td>
                                                <span className={`corr-pill corr-pill-${r.status.toLowerCase()}`}>
                                                    {r.status}
                                                </span>
                                            </td>
                                            <td>
                                                {r.status === "PENDING" && (
                                                    <>
                                                        <button
                                                            className="corr-btn corr-btn-approve"
                                                            onClick={() => openReview(r, "APPROVE")}
                                                        >
                                                            Approve
                                                        </button>
                                                        <button
                                                            className="corr-btn corr-btn-reject"
                                                            onClick={() => openReview(r, "REJECT")}
                                                        >
                                                            Reject
                                                        </button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                )}

                {reviewItem && (
                    <div className="corrections-review-overlay">
                        <div className="corrections-review">
                            <h3>
                                {reviewAction === "APPROVE" ? "Approve" : "Reject"} Correction
                            </h3>
                            <p>
                                {reviewItem.employeeName} — {reviewItem.attendanceDate}
                                <br />
                                {reviewItem.currentStatus} → {reviewItem.requestedStatus}
                            </p>
                            <textarea
                                rows={2}
                                placeholder="Optional note to employee..."
                                value={adminNote}
                                onChange={(e) => setAdminNote(e.target.value)}
                            />
                            <div className="corrections-review-actions">
                                <button className="cancel-btn" onClick={closeReview} disabled={reviewing}>
                                    Cancel
                                </button>
                                <button
                                    className={reviewAction === "APPROVE" ? "primary-btn" : "corr-btn corr-btn-reject"}
                                    onClick={confirmReview}
                                    disabled={reviewing}
                                >
                                    {reviewing ? "Saving..." : reviewAction === "APPROVE" ? "Confirm Approve" : "Confirm Reject"}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}