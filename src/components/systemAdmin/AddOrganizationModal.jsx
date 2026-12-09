import { useEffect, useState } from "react";
import { createOrganization } from "../../services/api";
import { getApiErrorMessage } from "../../utils/apiError";

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const NO_SPACES = /^\S+$/;

const EMPTY_FORM = {
    name: "",
    ownerFirstName: "",
    ownerLastName: "",
    ownerEmail: ""
};

// Quick checks so people get instant feedback. The backend checks again.
const validate = (form) => {
    const errors = {};
    const name = form.name.trim();

    if (name.length < 2) errors.name = "Enter the company name (at least 2 letters).";
    if (!NO_SPACES.test(form.ownerFirstName.trim()))
        errors.ownerFirstName = "Enter a first name without spaces.";
    if (!NO_SPACES.test(form.ownerLastName.trim()))
        errors.ownerLastName = "Enter a last name without spaces.";
    if (!EMAIL_REGEX.test(form.ownerEmail.trim()))
        errors.ownerEmail = "Enter a valid email address.";

    return errors;
};

function AddOrganizationModal({ onClose, onCreated }) {
    const [form, setForm] = useState(EMPTY_FORM);
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    // Close with the Escape key
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key === "Escape" && !submitting) onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [onClose, submitting]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((previous) => ({ ...previous, [name]: value }));
        setErrors((previous) => ({ ...previous, [name]: undefined }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (submitting) return;

        const found = validate(form);
        setErrors(found);
        setServerError("");
        if (Object.keys(found).length > 0) return;

        setSubmitting(true);
        try {
            const { data } = await createOrganization({
                name: form.name.trim(),
                ownerFirstName: form.ownerFirstName.trim(),
                ownerLastName: form.ownerLastName.trim(),
                ownerEmail: form.ownerEmail.trim()
            });
            onCreated(data);
        } catch (error) {
            setServerError(getApiErrorMessage(error, "Could not add the company."));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="sa-modal-backdrop">
            <div
                className="sa-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-company-title"
            >
                <h2 id="add-company-title">Add Company</h2>
                <p className="sa-muted">
                    The owner gets an email with a link to set a password.
                </p>

                <form onSubmit={handleSubmit} noValidate>
                    <label className="sa-field">
                        <span>Company name</span>
                        <input
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            maxLength={200}
                            autoFocus
                        />
                        {errors.name && <small className="sa-error">{errors.name}</small>}
                    </label>

                    <div className="sa-row">
                        <label className="sa-field">
                            <span>Owner first name</span>
                            <input
                                name="ownerFirstName"
                                value={form.ownerFirstName}
                                onChange={handleChange}
                                maxLength={100}
                            />
                            {errors.ownerFirstName && (
                                <small className="sa-error">{errors.ownerFirstName}</small>
                            )}
                        </label>

                        <label className="sa-field">
                            <span>Owner last name</span>
                            <input
                                name="ownerLastName"
                                value={form.ownerLastName}
                                onChange={handleChange}
                                maxLength={100}
                            />
                            {errors.ownerLastName && (
                                <small className="sa-error">{errors.ownerLastName}</small>
                            )}
                        </label>
                    </div>

                    <label className="sa-field">
                        <span>Owner email</span>
                        <input
                            name="ownerEmail"
                            type="email"
                            value={form.ownerEmail}
                            onChange={handleChange}
                            maxLength={255}
                        />
                        {errors.ownerEmail && (
                            <small className="sa-error">{errors.ownerEmail}</small>
                        )}
                    </label>

                    {serverError && (
                        <p className="sa-error" role="alert">
                            {serverError}
                        </p>
                    )}

                    <div className="sa-modal-actions">
                        <button
                            type="button"
                            className="sa-btn"
                            onClick={onClose}
                            disabled={submitting}
                        >
                            Cancel
                        </button>
                        <button type="submit" className="sa-btn sa-btn-primary" disabled={submitting}>
                            {submitting ? "Adding..." : "Add Company"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default AddOrganizationModal;