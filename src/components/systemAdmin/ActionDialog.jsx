import { useEffect, useState } from "react";

function ActionDialog({
    title,
    message,
    confirmLabel = "Confirm",
    askReason = false,
    reasonLabel = "Reason",
    tone = "primary",
    onConfirm,
    onClose
}) {
    const [reason, setReason] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key === "Escape" && !submitting) onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [onClose, submitting]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (submitting) return;

        const text = reason.trim();
        if (askReason && text.length < 3) {
            setError("Please enter a reason (at least 3 characters).");
            return;
        }

        setSubmitting(true);
        const ok = await onConfirm(text);
        setSubmitting(false);

        if (ok) onClose();
    };

    return (
        <div className="sa-modal-backdrop">
            <div className="sa-modal" role="dialog" aria-modal="true" aria-labelledby="action-dialog-title">
                <h2 id="action-dialog-title">{title}</h2>
                {message && <p className="sa-muted">{message}</p>}

                <form onSubmit={handleSubmit} noValidate>
                    {askReason && (
                        <label className="sa-field">
                            <span>{reasonLabel}</span>
                            <textarea
                                rows={3}
                                maxLength={500}
                                value={reason}
                                onChange={(e) => {
                                    setReason(e.target.value);
                                    setError("");
                                }}
                                autoFocus
                            />
                            {error && <small className="sa-error">{error}</small>}
                        </label>
                    )}

                    <div className="sa-modal-actions">
                        <button type="button" className="sa-btn" onClick={onClose} disabled={submitting}>
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className={tone === "danger" ? "sa-btn sa-danger-btn" : "sa-btn sa-btn-primary"}
                            disabled={submitting}
                        >
                            {submitting ? "Please wait..." : confirmLabel}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default ActionDialog;