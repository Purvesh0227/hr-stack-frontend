import { useState } from "react";
import {
    downloadEmployeeInviteTemplate,
    validateBulkInvite,
    importBulkInvite
} from "../../services/api";
import { useNotification } from "../../contexts/NotificationContext";
import { FiDownload, FiUploadCloud, FiCheckCircle, FiAlertCircle } from "react-icons/fi";
import "../../styles/BulkInvite.css";

function saveBlob(blob, name) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
}

export default function BulkInviteModal({ onClose, onImported }) {
    const { showNotification } = useNotification();
    const [file, setFile] = useState(null);
    const [rows, setRows] = useState(null);
    const [validCount, setValidCount] = useState(0);
    const [invalidCount, setInvalidCount] = useState(0);
    const [busy, setBusy] = useState(false);
    const [imported, setImported] = useState(null);

    const downloadTemplate = async () => {
        try {
            const res = await downloadEmployeeInviteTemplate();
            saveBlob(res.data, "employees-template.csv");
        } catch {
            showNotification("Unable to download template", "error");
        }
    };

    const handleValidate = async () => {
        if (!file) return showNotification("Please choose a CSV file", "error");
        setBusy(true);
        try {
            const res = await validateBulkInvite(file);
            setRows(res.data.rows || []);
            setValidCount(res.data.valid || 0);
            setInvalidCount(res.data.invalid || 0);
            setImported(null);
        } catch (e) {
            showNotification(e.response?.data?.error || "Validation failed", "error");
        } finally {
            setBusy(false);
        }
    };

    const handleImport = async () => {
        if (!file) return;
        setBusy(true);
        try {
            const res = await importBulkInvite(file);
            setImported(res.data.imported || []);
            showNotification("Bulk import complete.", "success");
            if (onImported) onImported();
        } catch (e) {
            showNotification(e.response?.data?.error || "Import failed", "error");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="corrections-overlay">
            <div className="bulk-modal">
                <div className="bulk-modal-header">
                    <div>
                        <h2>Bulk Invite Employees</h2>
                        <p>Upload a CSV with columns: firstName, lastName, email</p>
                    </div>
                    <button
                        className="corrections-close"
                        onClick={onClose}
                        disabled={busy}
                        aria-label="Close"
                    >
                        ×
                    </button>
                </div>

                {/* Step 1 — template + file */}
                <div className="bulk-actions">
                    <button
                        type="button"
                        className="secondary-btn bulk-template-btn"
                        onClick={downloadTemplate}
                        disabled={busy}
                    >
                        <FiDownload size={15} />
                        Download Template
                    </button>

                    <label className={`bulk-file-picker ${busy ? "disabled" : ""}`}>
                        <FiUploadCloud size={16} />
                        <span>{file ? file.name : "Choose CSV file"}</span>
                        <input
                            type="file"
                            accept=".csv,text/csv"
                            onChange={(e) => {
                                setFile(e.target.files?.[0] || null);
                                setRows(null);
                                setImported(null);
                            }}
                            disabled={busy}
                        />
                    </label>

                    <button
                        type="button"
                        className="primary-btn bulk-validate-btn"
                        onClick={handleValidate}
                        disabled={busy || !file}
                    >
                        {busy && !imported ? "Validating..." : "Validate"}
                    </button>
                </div>

                {/* Step 2 — validation summary + table */}
                {rows && (
                    <div className="bulk-results">
                        <div className="bulk-summary">
                            <span className="bulk-summary-ok">
                                <FiCheckCircle size={14} />
                                {validCount} valid
                            </span>
                            <span className="bulk-summary-bad">
                                <FiAlertCircle size={14} />
                                {invalidCount} invalid/skipped
                            </span>
                        </div>

                        <div className="bulk-table-wrap">
                            <table className="employee-table bulk-table">
                                <thead>
                                    <tr>
                                        <th>Row</th>
                                        <th>Name</th>
                                        <th>Email</th>
                                        <th>Status</th>
                                        <th>Message</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((r) => (
                                        <tr key={r.row}>
                                            <td>{r.row}</td>
                                            <td>{r.firstName} {r.lastName}</td>
                                            <td>{r.email}</td>
                                            <td>
                                                <span
                                                    className={`leave-pill leave-pill-${
                                                        r.status === "OK" || r.status === "IMPORTED"
                                                            ? "approved"
                                                            : "rejected"
                                                    }`}
                                                >
                                                    {r.status}
                                                </span>
                                            </td>
                                            <td>{r.message || "-"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {!imported && validCount > 0 && (
                            <div className="bulk-footer">
                                <button
                                    type="button"
                                    className="save-btn"
                                    onClick={handleImport}
                                    disabled={busy}
                                >
                                    {busy ? "Importing..." : `Import ${validCount} valid row(s)`}
                                </button>
                            </div>
                        )}

                        {imported && (
                            <p className="bulk-done">
                                Imported{" "}
                                <strong>
                                    {imported.filter((r) => r.status === "IMPORTED").length}
                                </strong>{" "}
                                row(s). Invitations sent.
                            </p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}