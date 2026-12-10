import { useEffect, useState } from "react";
import { inviteOrganizationAdmin } from "../../services/api";
import { getErrorMessage } from "../../utils/errorUtils";

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const NO_SPACES = /^\S+$/;

function InviteAdminModal({ orgId, onClose, onInvited }) {
    const [form, setForm] = useState({ firstName: "", lastName: "", email: "" });
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key === "Escape" && !submitting) onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [onClose, submitting]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: undefined }));
    };

    const validate = () => {
        const found = {};
        if (!NO_SPACES.test(form.firstName.trim())) found.firstName = "Enter a first name without spaces.";
        if (!NO_SPACES.test(form.lastName.trim())) found.lastName = "Enter a last name without spaces.";
        if (!EMAIL_REGEX.test(form.email.trim())) found.email = "Enter a valid email address.";
        return found;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (submitting) return;

        const found = validate();
        setErrors(found);
        setServerError("");
        if (Object.keys(found).length > 0) return;

        setSubmitting(true);
        try {
            const { data } = await inviteOrganizationAdmin(orgId, {
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                email: form.email.trim()
            });
            onInvited(data);
        } catch (error) {
            setServerError(getErrorMessage(error, "Could not send the invitation."));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="sa-modal-backdrop">
            <div className="sa-modal" role="dialog" aria-modal="true" aria-labelledby="invite-admin-title">
                <h2 id="invite-admin-title">Invite Admin</h2>
                <p className="sa-muted">The new admin gets an email link to set a password.</p>

                <form onSubmit={handleSubmit} noValidate>
                    <div className="sa-row">
                        <label className="sa-field">
                            <span>First name</span>
                            <input name="firstName" value={form.firstName} onChange={handleChange} maxLength={100} />
                            {errors.firstName && <small className="sa-error">{errors.firstName}</small>}
                        </label>
                        <label className="sa-field">
                            <span>Last name</span>
                            <input name="lastName" value={form.lastName} onChange={handleChange} maxLength={100} />
                            {errors.lastName && <small className="sa-error">{errors.lastName}</small>}
                        </label>
                    </div>

                    <label className="sa-field">
                        <span>Email</span>
                        <input name="email" type="email" value={form.email} onChange={handleChange} maxLength={255} />
                        {errors.email && <small className="sa-error">{errors.email}</small>}
                    </label>

                    {serverError && <p className="sa-error" role="alert">{serverError}</p>}

                    <div className="sa-modal-actions">
                        <button type="button" className="sa-btn" onClick={onClose} disabled={submitting}>
                            Cancel
                        </button>
                        <button type="submit" className="sa-btn sa-btn-primary" disabled={submitting}>
                            {submitting ? "Sending..." : "Send invite"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default InviteAdminModal;