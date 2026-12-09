import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { acceptInvitation, validateInvitation } from "../services/api";
import { getApiErrorMessage } from "../utils/apiError";
import "../styles/systemAdmin.css";

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@#$%^&+=!.*_-]).{8,}$/;
const MOBILE_REGEX = /^[0-9]{10}$/;

// Opened from the email link: /set-password?token=...
function SetPassword() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token") || "";

    const [invite, setInvite] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [loading, setLoading] = useState(true);

    const [form, setForm] = useState({ mobile: "", password: "", confirm: "" });
    const [formError, setFormError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [done, setDone] = useState(false);

    useEffect(() => {
        if (!token) {
            setLoadError("This link is invalid.");
            setLoading(false);
            return undefined;
        }

        let cancelled = false;

        validateInvitation(token)
            .then(({ data }) => {
                if (!cancelled) setInvite(data);
            })
            .catch((error) => {
                if (!cancelled) {
                    setLoadError(getApiErrorMessage(error, "This link is invalid."));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [token]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((previous) => ({ ...previous, [name]: value }));
        setFormError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (submitting) return;

        if (!MOBILE_REGEX.test(form.mobile.trim())) {
            setFormError("Mobile number must be 10 digits.");
            return;
        }
        if (!PASSWORD_REGEX.test(form.password)) {
            setFormError(
                "Password needs 8+ characters with an uppercase letter, a lowercase letter, a digit and a special character."
            );
            return;
        }
        if (form.password !== form.confirm) {
            setFormError("The two passwords do not match.");
            return;
        }

        setSubmitting(true);
        try {
            await acceptInvitation({
                token,
                mobile: form.mobile.trim(),
                password: form.password
            });
            setDone(true);
        } catch (error) {
            setFormError(getApiErrorMessage(error, "Could not set the password."));
        } finally {
            setSubmitting(false);
        }
    };

    let content;

    if (loading) {
        content = <p className="sa-muted">Checking your link...</p>;
    } else if (loadError) {
        content = (
            <>
                <h1>Link not available</h1>
                <p role="alert">{loadError}</p>
                <Link to="/login">Go to login</Link>
            </>
        );
    } else if (done) {
        content = (
            <>
                <h1>Password set</h1>
                <p>Your account is ready. You can log in now.</p>
                <Link className="sa-btn sa-btn-primary" to="/login">
                    Go to login
                </Link>
            </>
        );
    } else {
        content = (
            <>
                <h1>Set your password</h1>
                <p className="sa-muted">
                    {invite.organizationName} · {invite.email}
                </p>

                <form onSubmit={handleSubmit} noValidate>
                    <label className="sa-field">
                        <span>Email</span>
                        <input value={invite.email} disabled readOnly />
                    </label>

                    <label className="sa-field">
                        <span>Mobile number</span>
                        <input
                            name="mobile"
                            inputMode="numeric"
                            maxLength={10}
                            value={form.mobile}
                            onChange={handleChange}
                            autoFocus
                        />
                    </label>

                    <label className="sa-field">
                        <span>Password</span>
                        <input
                            name="password"
                            type="password"
                            autoComplete="new-password"
                            value={form.password}
                            onChange={handleChange}
                        />
                    </label>

                    <label className="sa-field">
                        <span>Confirm password</span>
                        <input
                            name="confirm"
                            type="password"
                            autoComplete="new-password"
                            value={form.confirm}
                            onChange={handleChange}
                        />
                    </label>

                    {formError && (
                        <p className="sa-error" role="alert">
                            {formError}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="sa-btn sa-btn-primary sa-btn-block"
                        disabled={submitting}
                    >
                        {submitting ? "Saving..." : "Set password"}
                    </button>
                </form>
            </>
        );
    }

    return (
        <div className="sa-center-page">
            <div className="sa-center-card">{content}</div>
        </div>
    );
}

export default SetPassword;