import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    FiCheckCircle,
    FiPauseCircle,
    FiPlayCircle,
    FiRefreshCw,
    FiUserPlus,
    FiXCircle
} from "react-icons/fi";
import ActionDialog from "../../components/systemAdmin/ActionDialog";
import InviteAdminModal from "../../components/systemAdmin/InviteAdminModal";
import { useNotification } from "../../contexts/NotificationContext";
import {
    activateOrganization,
    approveOrganization,
    getOrganizationAuditLog,
    getOrganizationDetail,
    getOrganizationDocumentViewUrl,
    regenerateOrganizationCode,
    rejectOrganization,
    rejectOrganizationDocument,
    suspendOrganization,
    uploadOrganizationDocument,
    verifyOrganizationDocument
} from "../../services/api";
import { getErrorMessage } from "../../utils/errorUtils";
import { formatDate } from "../../utils/dateUtils";
import "../../styles/systemAdmin.css";

const DOC_TYPES = [
    { key: "UDYAM", label: "Udyam Registration" },
    { key: "SHOP_ACT", label: "Shop Act Licence" }
];

const STATUS_LABEL = {
    ACTIVE: "Active",
    PENDING_APPROVAL: "Pending approval",
    SUSPENDED: "Suspended",
    REJECTED: "Rejected"
};

const DOC_STATUS_LABEL = {
    PENDING: "Pending review",
    VERIFIED: "Verified",
    REJECTED: "Rejected"
};

const AUDIT_LABEL = {
    ORG_CREATED: "Company created",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    SUSPENDED: "Suspended",
    ACTIVATED: "Activated",
    DOC_UPLOADED: "Document uploaded",
    DOC_VERIFIED: "Document verified",
    DOC_REJECTED: "Document rejected",
    DOC_VIEWED: "Document viewed",
    CODE_REGENERATED: "Code regenerated",
    ORG_RENAMED: "Company renamed",
    ADMIN_INVITED: "Admin invited",
};

const formatDateTime = (millis) => (millis ? new Date(millis).toLocaleString() : "-");

function OrganizationDetailSkeleton() {
    return (
        <div className="admins-page sa-organization-detail sa-organization-skeleton" role="status" aria-label="Loading organization details">
            <div className="sa-org-skeleton-heading" aria-hidden="true">
                <span className="sa-skeleton sa-org-skeleton-back" />
                <span className="sa-skeleton sa-org-skeleton-title" />
                <span className="sa-skeleton sa-org-skeleton-subtitle" />
            </div>

            <section className="admin-card" aria-hidden="true">
                <div className="admin-card-header">
                    <span className="sa-skeleton sa-org-skeleton-section-title" />
                </div>
                <div className="sa-detail-grid sa-org-skeleton-info">
                    {Array.from({ length: 5 }, (_, index) => (
                        <div className="sa-org-skeleton-field" key={index}>
                            <span className="sa-skeleton sa-org-skeleton-label" />
                            <span className="sa-skeleton sa-org-skeleton-value" />
                        </div>
                    ))}
                </div>
            </section>

            <section className="admin-card" aria-hidden="true">
                <div className="admin-card-header">
                    <span className="sa-skeleton sa-org-skeleton-section-title" />
                </div>
                <div className="sa-org-skeleton-actions">
                    {Array.from({ length: 3 }, (_, index) => (
                        <span className="sa-skeleton sa-org-skeleton-action" key={index} />
                    ))}
                </div>
            </section>

            <section className="admin-card sa-org-skeleton-content" aria-hidden="true">
                <div className="admin-card-header">
                    <span className="sa-skeleton sa-org-skeleton-section-title" />
                </div>
                <div className="sa-org-skeleton-rows">
                    {Array.from({ length: 4 }, (_, index) => (
                        <span className="sa-skeleton sa-org-skeleton-row" key={index} />
                    ))}
                </div>
            </section>
        </div>
    );
}

function OrganizationDetailPage() {
    const { id } = useParams();
    const { showNotification } = useNotification();

    const [org, setOrg] = useState(null);
    const [audit, setAudit] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const [busy, setBusy] = useState("");
    const [dialog, setDialog] = useState(null);
    const [showInvite, setShowInvite] = useState(false);

    const [docNumbers, setDocNumbers] = useState({});
    const [docFiles, setDocFiles] = useState({});

    const refreshAudit = useCallback(() => {
        getOrganizationAuditLog(id).then(({ data }) => setAudit(data)).catch(() => {});
    }, [id]);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setLoadError("");

        Promise.all([getOrganizationDetail(id), getOrganizationAuditLog(id)])
            .then(([detail, history]) => {
                if (cancelled) return;
                setOrg(detail.data);
                setAudit(history.data);
            })
            .catch((error) => {
                if (!cancelled) setLoadError(getErrorMessage(error, "Could not load this company."));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => { cancelled = true; };
    }, [id]);

    const runAction = async (key, request, successMessage) => {
        setBusy(key);
        try {
            const { data } = await request();
            setOrg(data);
            if (successMessage) showNotification(successMessage, "success");
            refreshAudit();
            return true;
        } catch (error) {
            showNotification(getErrorMessage(error, "Action failed. Please try again."), "error");
            return false;
        } finally {
            setBusy("");
        }
    };

    const handleCopyCode = async () => {
        try {
            await navigator.clipboard.writeText(org.orgCode);
            showNotification("Company code copied.", "success");
        } catch {
            showNotification("Could not copy the code.", "error");
        }
    };

    const handleView = async (docType) => {
        try {
            const { data } = await getOrganizationDocumentViewUrl(id, docType);
            window.open(data.url, "_blank", "noopener,noreferrer");
        } catch (error) {
            showNotification(getErrorMessage(error, "Could not open the document."), "error");
        }
    };

    const handleUpload = async (docType) => {
        const number = (docNumbers[docType] || "").trim();
        const file = docFiles[docType];

        if (!number) return showNotification("Enter the document number first.", "error");
        if (!file) return showNotification("Choose a file first.", "error");

        const formData = new FormData();
        formData.append("docType", docType);
        formData.append("docNumber", number);
        formData.append("file", file);

        const ok = await runAction(`upload-${docType}`, () => uploadOrganizationDocument(id, formData), "Document uploaded.");

        if (ok) {
            setDocNumbers((prev) => ({ ...prev, [docType]: "" }));
            setDocFiles((prev) => ({ ...prev, [docType]: null }));
        }
    };

    const askApprove = () => setDialog({
        title: "Approve company?",
        message: "The company becomes active and its users can sign in.",
        confirmLabel: "Approve",
        onConfirm: () => runAction("approve", () => approveOrganization(id), "Company approved.")
    });

    const askReject = () => setDialog({
        title: "Reject company?",
        message: "The owner sees this reason on their status screen.",
        confirmLabel: "Reject",
        tone: "danger",
        askReason: true,
        reasonLabel: "Reason for rejection",
        onConfirm: (reason) => runAction("reject", () => rejectOrganization(id, reason), "Company rejected.")
    });

    const askSuspend = () => setDialog({
        title: "Suspend company?",
        message: "Every user in this company is blocked right away.",
        confirmLabel: "Suspend",
        tone: "danger",
        askReason: true,
        reasonLabel: "Reason for suspension",
        onConfirm: (reason) => runAction("suspend", () => suspendOrganization(id, reason), "Company suspended.")
    });

    const askActivate = () => setDialog({
        title: "Activate company?",
        message: "Users of this company get access again.",
        confirmLabel: "Activate",
        onConfirm: () => runAction("activate", () => activateOrganization(id), "Company activated.")
    });

    const askRegenerate = () => setDialog({
        title: "Regenerate company code?",
        message: "New employee IDs use the new code. Existing employee IDs do not change.",
        confirmLabel: "Regenerate",
        onConfirm: () => runAction("regenerate", () => regenerateOrganizationCode(id), "Company code regenerated.")
    });

    const askDocReject = (docType, label) => setDialog({
        title: `Reject ${label}?`,
        message: "The owner sees this reason and can upload the document again.",
        confirmLabel: "Reject document",
        tone: "danger",
        askReason: true,
        reasonLabel: "Reason",
        onConfirm: (reason) => runAction(`reject-${docType}`, () => rejectOrganizationDocument(id, docType, reason), "Document rejected.")
    });

    if (loading) return <OrganizationDetailSkeleton />;

    if (loadError) {
        return (
            <div className="admin-card">
                <p className="sa-error" role="alert">{loadError}</p>
                <Link to="/organizations" className="secondary-btn">Back to companies</Link>
            </div>
        );
    }

    if (!org) return null;

    const isPending = org.status === "PENDING_APPROVAL";
    const isActive = org.status === "ACTIVE";
    const isSuspended = org.status === "SUSPENDED";
    const canInviteAdmin = isActive || isPending;
    const docOf = (type) => org.documents.find((d) => d.docType === type);

    return (
        <>
            <div className="admins-page sa-organization-detail">
                {/* Header */}
                <div className="admins-page-header">
                    <div className="sa-org-heading">
                        <Link to="/organizations" className="sa-org-back-link">← Back to Companies</Link>
                        <p className="dashboard-eyebrow">Organization details</p>
                        <div className="sa-org-title-row">
                            <h1>{org.name}</h1>
                            <span className={`sa-pill sa-pill-${org.status.toLowerCase()}`}>
                                {STATUS_LABEL[org.status] || org.status}
                            </span>
                        </div>
                        <p className="admins-page-subtitle">Manage company information, documents, admins, and access.</p>
                    </div>
                </div>

                {/* Company info */}
                <div className="admin-card">
                    <div className="admin-card-header">
                        <div><h2>Company Info</h2></div>
                    </div>

                    <div className="sa-detail-grid">
                        <div className="sa-info-item">
                            <span>Code</span>
                            <div className="sa-info-code">
                                <strong><code>{org.orgCode}</code></strong>
                                <button type="button" className="secondary-btn" onClick={handleCopyCode}>
                                    Copy
                                </button>
                            </div>
                        </div>
                        <div className="sa-info-item">
                            <span>Source</span>
                            <strong>{org.source === "SELF_REGISTERED" ? "Self registered" : "Added by system admin"}</strong>
                        </div>
                        <div className="sa-info-item">
                            <span>Employees</span>
                            <strong>{org.employeeCount}</strong>
                        </div>
                        <div className="sa-info-item">
                            <span>Added</span>
                            <strong>{formatDate(org.createdOn)}</strong>
                        </div>
                        <div className="sa-info-item">
                            <span>Approved</span>
                            <strong>{formatDate(org.approvedOn)}</strong>
                        </div>
                    </div>

                    {org.rejectionReason && <p className="sa-error">Rejected: {org.rejectionReason}</p>}
                    {org.suspendReason && <p className="sa-error">Suspended: {org.suspendReason}</p>}
                </div>

                {/* Actions */}
                <section className="admin-card sa-actions-card" aria-labelledby="sa-actions-title">
                    <div className="admin-card-header">
                        <div><h2 id="sa-actions-title">Actions</h2></div>
                    </div>
                    <div className="sa-action-bar">
                        {isPending && (
                            <button type="button" className="sa-action-button sa-action-button-primary" disabled={!!busy} onClick={askApprove}>
                                <span className="sa-action-icon" aria-hidden="true"><FiCheckCircle /></span>
                                <span className="sa-action-copy">Approve</span>
                            </button>
                        )}
                        {isPending && (
                            <button type="button" className="sa-action-button sa-action-button-danger" disabled={!!busy} onClick={askReject}>
                                <span className="sa-action-icon" aria-hidden="true"><FiXCircle /></span>
                                <span className="sa-action-copy">Reject</span>
                            </button>
                        )}
                        {isActive && (
                            <button type="button" className="sa-action-button sa-action-button-danger" disabled={!!busy} onClick={askSuspend}>
                                <span className="sa-action-icon" aria-hidden="true"><FiPauseCircle /></span>
                                <span className="sa-action-copy">Suspend</span>
                            </button>
                        )}
                        {isSuspended && (
                            <button type="button" className="sa-action-button sa-action-button-primary" disabled={!!busy} onClick={askActivate}>
                                <span className="sa-action-icon" aria-hidden="true"><FiPlayCircle /></span>
                                <span className="sa-action-copy">Activate</span>
                            </button>
                        )}
                        <button type="button" className="sa-action-button" disabled={!!busy} onClick={askRegenerate}>
                            <span className="sa-action-icon" aria-hidden="true"><FiRefreshCw /></span>
                            <span className="sa-action-copy">Regenerate code</span>
                        </button>
                        {canInviteAdmin && (
                            <button type="button" className="sa-action-button" disabled={!!busy} onClick={() => setShowInvite(true)}>
                                <span className="sa-action-icon" aria-hidden="true"><FiUserPlus /></span>
                                <span className="sa-action-copy">Invite admin</span>
                            </button>
                        )}
                    </div>
                </section>

                {/* Documents Table */}
                <div className="admin-card">
                    <div className="admin-card-header">
                        <div>
                            <h2>Documents</h2>
                            <p>Both documents are needed before approving a self-registered company.</p>
                        </div>
                    </div>

                    <div className="employee-table-wrapper">
                        <table className="employee-table">
                            <thead>
                                <tr>
                                    <th>Document Type</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                    <th>Upload / Replace</th>
                                </tr>
                            </thead>
                            <tbody>
                                {DOC_TYPES.map(({ key, label }) => {
                                    const doc = docOf(key);
                                    return (
                                        <tr key={key}>
                                            <td>
                                                <strong>{label}</strong>
                                                {doc && <div className="sa-muted" style={{ fontSize: "0.8rem", marginTop: "4px" }}>No. {doc.docNumberMasked}</div>}
                                            </td>
                                            <td>
                                                {doc ? (
                                                    <div>
                                                        <span className={`sa-pill sa-pill-${doc.status.toLowerCase()}`}>
                                                            {DOC_STATUS_LABEL[doc.status] || doc.status}
                                                        </span>
                                                        {doc.status === "REJECTED" && doc.remark && (
                                                            <div className="sa-error" style={{ fontSize: "0.8rem", marginTop: "4px" }}>{doc.remark}</div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="sa-muted">Not uploaded</span>
                                                )}
                                            </td>
                                            <td>
                                                <div className="sa-doc-actions">
                                                    {doc && (
                                                        <button type="button" className="sa-btn sa-btn-ghost" onClick={() => handleView(key)}>
                                                            View
                                                        </button>
                                                    )}
                                                    {doc && doc.status === "PENDING" && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                className="primary-btn"
                                                                disabled={!!busy}
                                                                onClick={() => runAction(`verify-${key}`, () => verifyOrganizationDocument(id, key), `${label} verified.`)}
                                                            >
                                                                Verify
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="secondary-btn sa-danger-btn"
                                                                disabled={!!busy}
                                                                onClick={() => askDocReject(key, label)}
                                                            >
                                                                Reject
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                            <td>
                                                <div className="sa-doc-upload">
                                                    <input
                                                        className="filter-control"
                                                        placeholder="Document number"
                                                        maxLength={50}
                                                        value={docNumbers[key] || ""}
                                                        onChange={(e) => setDocNumbers((prev) => ({ ...prev, [key]: e.target.value }))}
                                                    />
                                                    <input
                                                        type="file"
                                                        accept=".pdf,.jpg,.jpeg,.png"
                                                        onChange={(e) => setDocFiles((prev) => ({ ...prev, [key]: e.target.files?.[0] || null }))}
                                                    />
                                                    <button
                                                        type="button"
                                                        className="sa-btn sa-btn-primary"
                                                        disabled={!!busy}
                                                        onClick={() => handleUpload(key)}
                                                    >
                                                        {doc ? "Replace" : "Upload"}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Admins */}
                <div className="admin-card">
                    <div className="admin-card-header">
                        <div>
                            <h2>Admins</h2>
                            <p>{org.admins.length} admin{org.admins.length === 1 ? "" : "s"}</p>
                        </div>
                    </div>

                    {org.admins.length === 0 ? (
                        <p className="no-attendance">No admins yet.</p>
                    ) : (
                        <div className="employee-table-wrapper">
                            <table className="employee-table">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Emp ID</th>
                                        <th>Email</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {org.admins.map((admin) => (
                                        <tr key={admin.id}>
                                            <td>{admin.firstName} {admin.lastName}</td>
                                            <td><code>{admin.empId}</code></td>
                                            <td>{admin.email}</td>
                                            <td>
                                                <span className={`sa-admin-status${admin.status === "ACTIVE" ? " sa-admin-status-active" : ""}`}>
                                                    {admin.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* History */}
                <section className="admin-card sa-history-card" aria-labelledby="sa-history-title">
                    <div className="admin-card-header">
                        <div>
                            <h2 id="sa-history-title">Activity history</h2>
                            <p>Recent organization changes.</p>
                        </div>
                        <span className="sa-history-count">{audit.length} {audit.length === 1 ? "event" : "events"}</span>
                    </div>

                    {audit.length === 0 ? (
                        <div className="sa-history-empty">
                            <strong>No activity yet</strong>
                            <p>Actions taken on this company will appear here.</p>
                        </div>
                    ) : (
                        <ol className="sa-audit-list">
                            {audit.map((item, index) => (
                                <li className="sa-audit-item" key={`${item.createdOn}-${index}`}>
                                    <span className="sa-audit-marker" aria-hidden="true" />
                                    <div className="sa-audit-content">
                                        <strong>{AUDIT_LABEL[item.action] || item.action}</strong>
                                        {item.details && <p>{item.details}</p>}
                                    </div>
                                    <time>{formatDateTime(item.createdOn)}</time>
                                </li>
                            ))}
                        </ol>
                    )}
                </section>
            </div>

            {dialog && <ActionDialog {...dialog} onClose={() => setDialog(null)} />}

            {showInvite && (
                <InviteAdminModal
                    orgId={id}
                    onClose={() => setShowInvite(false)}
                    onInvited={(data) => {
                        setOrg(data);
                        setShowInvite(false);
                        showNotification("Invitation sent to the new admin.", "success");
                        refreshAudit();
                    }}
                />
            )}
        </>
    );
}

export default OrganizationDetailPage;