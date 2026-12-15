import { useCallback, useEffect, useState } from "react";
import {
    createAdminInvite,
    getPendingAdminInvites,
    resendAdminInvite,
    cancelAdminInvite
} from "../../services/api";
import { getApiErrorMessage } from "../../utils/apiError";
import "../../styles/inviteEmployee.css";

const EMPTY = { firstName: "", lastName: "", email: "" };

function InviteAdminSection() {
    const [invites, setInvites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");

    const [open, setOpen] = useState(false);
    const [form, setForm] = useState(EMPTY);
    const [formError, setFormError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const load = useCallback(async () => {
        try {
            const { data } = await getPendingAdminInvites();
            setInvites(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(getApiErrorMessage(err, "Could not load pending admin invites."));
            setInvites([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleInvite = async (e) => {
        e.preventDefault();
        setFormError("");
        setSubmitting(true);
        try {
            await createAdminInvite({
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                email: form.email.trim()
            });
            setNotice("Admin invitation sent.");
            setOpen(false);
            setForm(EMPTY);
            await load();
        } catch (err) {
            setFormError(getApiErrorMessage(err, "Could not send the invitation."));
        } finally {
            setSubmitting(false);
        }
    };

    const handleResend = async (id) => {
        setError("");
        try {
            await resendAdminInvite(id);
            setNotice("Admin invitation resent. The old link no longer works.");
            await load();
        } catch (err) {
            setError(getApiErrorMessage(err, "Could not resend."));
        }
    };

    const handleCancel = async (id) => {
        if (!window.confirm("Cancel this admin invitation? The link will stop working.")) return;
        setError("");
        try {
            await cancelAdminInvite(id);
            setNotice("Admin invitation cancelled.");
            await load();
        } catch (err) {
            setError(getApiErrorMessage(err, "Could not cancel."));
        }
    };

    const fmt = (v) => {
        if (!v) return "-";
        const d = new Date(v);
        return isNaN(d.getTime()) ? "-" : d.toLocaleDateString();
    };

    return (
        <section className="invite-employee-section">
            <div className="invite-employee-header">
                <h2>Pending Admin Invites</h2>
                <button
                    type="button"
                    className="ie-btn ie-btn-primary"
                    onClick={() => { setOpen(true); setFormError(""); }}
                >
                    Invite Admin
                </button>
            </div>

            {notice && <div className="ie-msg ie-msg-ok">{notice}</div>}
            {error && <div className="ie-msg ie-msg-err">{error}</div>}

            {loading ? (
                <p>Loading...</p>
            ) : invites.length === 0 ? (
                <p>No pending admin invites.</p>
            ) : (
                <div className="ie-table-wrap">
                    <table className="ie-table">
                        <thead>
                            <tr>
                                <th>Name</th><th>Email</th><th>Sent</th><th>Expires</th><th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invites.map((inv) => (
                                <tr key={inv.id}>
                                    <td>{inv.firstName} {inv.lastName}</td>
                                    <td>{inv.email}</td>
                                    <td>{fmt(inv.createdOn)}</td>
                                    <td>{fmt(inv.expiresOn)}</td>
                                    <td>
                                        <button type="button" className="ie-btn ie-btn-ghost ie-btn-sm"
                                            onClick={() => handleResend(inv.id)}>Resend</button>
                                        <button type="button" className="ie-btn ie-btn-danger ie-btn-sm"
                                            onClick={() => handleCancel(inv.id)}>Cancel</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {open && (
                <div className="ie-backdrop" onClick={() => !submitting && setOpen(false)}>
                    <div
                        className="ie-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="invite-admin-title"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2 id="invite-admin-title">Invite Admin</h2>
                        <p className="ie-modal-sub">
                            They get an email with a link to set their password and join as an admin.
                        </p>
                        <form className="ie-form" onSubmit={handleInvite}>
                            <div className="ie-row">
                                <div className="ie-field">
                                    <label htmlFor="ia-first">First name</label>
                                    <input id="ia-first" name="firstName" value={form.firstName}
                                        onChange={handleChange} required autoFocus />
                                </div>
                                <div className="ie-field">
                                    <label htmlFor="ia-last">Last name</label>
                                    <input id="ia-last" name="lastName" value={form.lastName}
                                        onChange={handleChange} required />
                                </div>
                            </div>
                            <div className="ie-field">
                                <label htmlFor="ia-email">Email</label>
                                <input id="ia-email" type="email" name="email" value={form.email}
                                    onChange={handleChange} placeholder="admin@company.com" required />
                            </div>
                            {formError && <div className="ie-msg ie-msg-err">{formError}</div>}
                            <div className="ie-actions">
                                <button type="button" className="ie-btn ie-btn-ghost"
                                    onClick={() => setOpen(false)} disabled={submitting}>Cancel</button>
                                <button type="submit" className="ie-btn ie-btn-primary" disabled={submitting}>
                                    {submitting ? "Sending..." : "Send invite"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}

export default InviteAdminSection;