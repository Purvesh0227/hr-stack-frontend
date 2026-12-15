import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { validateInvitation, acceptInvitation } from "../services/api";
import { getApiErrorMessage } from "../utils/apiError";
import { useNotification } from "../contexts/NotificationContext";
import { getPasswordChecks, doPasswordsMatch, isValidPhone } from "../utils/validators";
import useSubmitLock from "../hooks/useSubmitLock";
import { FiEye, FiEyeOff, FiCheck, FiX } from "react-icons/fi";
import "../styles/global.css";

// Only opened from the invite email: /register?token=...
function Register() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token") || "";

    const { showNotification } = useNotification();
    const [loading, run] = useSubmitLock();

    const [invite, setInvite] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [checking, setChecking] = useState(true);

    const [mobile, setMobile] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [submitted, setSubmitted] = useState(false);

    // ---- load the invite ----
    useEffect(() => {
        if (!token) {
            setLoadError("Registration needs an invite link from your company admin.");
            setChecking(false);
            return undefined;
        }

        let cancelled = false;
        validateInvitation(token)
            .then(({ data }) => {
                if (cancelled) return;
                if (data.role !== "EMPLOYEE") {
                    setLoadError("This link is not an employee invite.");
                } else {
                    setInvite(data);
                }
            })
            .catch((err) => {
                if (!cancelled) setLoadError(getApiErrorMessage(err, "This link is invalid."));
            })
            .finally(() => {
                if (!cancelled) setChecking(false);
            });

        return () => { cancelled = true; };
    }, [token]);

    // ---- validation ----
    const phoneValid = isValidPhone(mobile);
    const {
        hasMinLength,
        hasUpperCase,
        hasLowerCase,
        hasNumber,
        hasSpecial
    } = getPasswordChecks(password);
    const passwordsMatch = doPasswordsMatch(password, confirmPassword);
    const passwordValid =
        hasMinLength && hasUpperCase && hasLowerCase && hasNumber && hasSpecial;
    const formValid =
        phoneValid && passwordValid && passwordsMatch && !loading;

    // ---- submit ----
    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formValid) return;

        run(async () => {
            try {
                await acceptInvitation({ token, mobile, password });
                setSubmitted(true);
                showNotification("Account created. You can log in now.", "success");
            } catch (error) {
                showNotification(
                    getApiErrorMessage(error, "Could not complete registration."),
                    "error"
                );
            }
        });
    };

    // ---- states ----
        if (checking) {
        return (
            <div className="register-page register-page-centered">
                <p>Checking your invite link...</p>
            </div>
        );
    }

    if (loadError) {
        return (
            <div className="register-page register-page-centered">
                <div className="register-card register-centered-card">
                    <div className="register-header">
                        <h2>Invite link problem</h2>
                        <p>{loadError}</p>
                    </div>
                    <Link to="/login" className="register-submit-btn register-centered-btn">
                        Back to login
                    </Link>
                </div>
            </div>
        );
    }

        if (submitted) {
        return (
            <div className="register-page register-page-centered">
                <div className="register-card register-centered-card">
                    <div className="register-header">
                        <h2>Account created</h2>
                        <p>You can now log in with your email and password.</p>
                    </div>
                    <Link to="/login" className="register-submit-btn register-centered-btn">
                        Go to login
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="register-page">

            {/* LEFT BRAND PANEL */}
            <section className="register-brand-panel">
                <div className="register-brand-content">
                    <div className="register-logo">HRStack</div>
                    <div className="register-brand-copy">
                        <span className="register-brand-eyebrow">Employee Management Platform</span>
                        <h1>
                            Build your profile.
                            <span>Join your team.</span>
                        </h1>
                        <p>
                            You were invited to join <strong>{invite.organizationName}</strong>.
                            Set your password to activate your account.
                        </p>
                    </div>
                </div>
            </section>

            {/* RIGHT FORM PANEL */}
            <section className="register-form-panel">
                <form className="register-card" onSubmit={handleSubmit}>

                    <div className="register-mobile-logo">HRStack</div>

                    <div className="register-header">
                        <h2>Create your account</h2>
                        <p>
                            Set your password for <strong>{invite.organizationName}</strong>.
                            Email and company are locked by your invite.
                        </p>
                    </div>

                    {/* LOCKED: name */}
                    <div className="register-name-row">
                        <div className="register-field">
                            <label>First name</label>
                            <input value={invite.firstName} disabled readOnly />
                        </div>
                        <div className="register-field">
                            <label>Last name</label>
                            <input value={invite.lastName} disabled readOnly />
                        </div>
                    </div>

                    {/* LOCKED: email + company */}
                    <div className="register-field">
                        <label>Email address</label>
                        <input value={invite.email} disabled readOnly />
                        <p className="register-validation valid">
                            <FiCheck /> Verified by your invite link
                        </p>
                    </div>

                    <div className="register-field">
                        <label>Company</label>
                        <input value={invite.organizationName} disabled readOnly />
                    </div>

                    {/* MOBILE */}
                    <div className="register-field">
                        <label htmlFor="mobile">Mobile number</label>
                        <input
                            id="mobile"
                            type="text"
                            name="mobile"
                            placeholder="10-digit mobile number"
                            value={mobile}
                            onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
                            maxLength="10"
                            required
                        />
                        {mobile !== "" && (
                            <p className={`register-validation ${phoneValid ? "valid" : "invalid"}`}>
                                {phoneValid ? <FiCheck /> : <FiX />}
                                {phoneValid
                                    ? "Valid mobile number"
                                    : "Mobile number must contain exactly 10 digits"}
                            </p>
                        )}
                    </div>

                    {/* PASSWORD */}
                    <div className="register-field">
                        <label htmlFor="password">Password</label>
                        <div className="register-password-wrapper">
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                name="password"
                                placeholder="Create a password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                className="register-password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? <FiEyeOff size={17} /> : <FiEye size={17} />}
                            </button>
                        </div>

                        <div className="password-rules">
                            <span className={hasMinLength ? "rule-valid" : "rule-invalid"}>
                                {hasMinLength ? <FiCheck /> : <FiX />} 8 characters
                            </span>
                            <span className={hasUpperCase ? "rule-valid" : "rule-invalid"}>
                                {hasUpperCase ? <FiCheck /> : <FiX />} Uppercase
                            </span>
                            <span className={hasLowerCase ? "rule-valid" : "rule-invalid"}>
                                {hasLowerCase ? <FiCheck /> : <FiX />} Lowercase
                            </span>
                            <span className={hasNumber ? "rule-valid" : "rule-invalid"}>
                                {hasNumber ? <FiCheck /> : <FiX />} Number
                            </span>
                            <span className={hasSpecial ? "rule-valid" : "rule-invalid"}>
                                {hasSpecial ? <FiCheck /> : <FiX />} Special character
                            </span>
                        </div>
                    </div>

                    {/* CONFIRM PASSWORD */}
                    <div className="register-field">
                        <label htmlFor="confirmPassword">Confirm password</label>
                        <div className="register-password-wrapper">
                            <input
                                id="confirmPassword"
                                type={showConfirmPassword ? "text" : "password"}
                                name="confirmPassword"
                                placeholder="Confirm your password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                className="register-password-toggle"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                            >
                                {showConfirmPassword ? <FiEyeOff size={17} /> : <FiEye size={17} />}
                            </button>
                        </div>

                        {confirmPassword !== "" && (
                            <p className={`register-validation ${passwordsMatch ? "valid" : "invalid"}`}>
                                {passwordsMatch ? <FiCheck /> : <FiX />}
                                {passwordsMatch ? "Passwords match" : "Passwords do not match"}
                            </p>
                        )}
                    </div>

                    {/* SUBMIT */}
                    <button
                        type="submit"
                        className="register-submit-btn"
                        disabled={!formValid}
                    >
                        {loading ? "Creating account..." : "Create account"}
                    </button>

                    <div className="register-login">
                        <span>Already have an account?</span>
                        <Link to="/login">Sign in</Link>
                    </div>

                </form>
            </section>

        </div>
    );
}

export default Register;