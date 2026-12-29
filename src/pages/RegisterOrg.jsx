import { useState } from "react";
import { Link } from "react-router-dom";
import {
    sendEmailVerificationOtp,
    verifyEmailOtp,
    registerOrganization
} from "../services/api";
import { getApiErrorMessage } from "../utils/apiError";
import { useNotification } from "../contexts/NotificationContext";
import useSubmitLock from "../hooks/useSubmitLock";
import { isValidEmail } from "../utils/validators";
import "../styles/registerOrg.css";

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const ALLOWED_FILE_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const DOC_NUMBER_REGEX = /^[A-Za-z0-9/-]{3,50}$/;
const NO_SPACES = /^\S+$/;

function RegisterOrg() {
    const { showNotification } = useNotification();
    const [loading, run] = useSubmitLock();

    const [orgName, setOrgName] = useState("");
    const [ownerFirstName, setOwnerFirstName] = useState("");
    const [ownerLastName, setOwnerLastName] = useState("");
    const [ownerEmail, setOwnerEmail] = useState("");
    const [udyamNumber, setUdyamNumber] = useState("");
    const [shopActNumber, setShopActNumber] = useState("");
    const [udyamFile, setUdyamFile] = useState(null);
    const [shopActFile, setShopActFile] = useState(null);

    const [otpSentTo, setOtpSentTo] = useState("");
    const [otp, setOtp] = useState("");
    const [verifiedEmail, setVerifiedEmail] = useState("");
    const [sendingOtp, setSendingOtp] = useState(false);
    const [verifyingOtp, setVerifyingOtp] = useState(false);

    const [submitted, setSubmitted] = useState(false);
    const [submitError, setSubmitError] = useState("");

    const normalizedEmail = ownerEmail.trim().toLowerCase();
    const emailValid = isValidEmail(ownerEmail);
    const emailVerified = verifiedEmail === normalizedEmail && normalizedEmail !== "";
    const otpSent = otpSentTo === normalizedEmail && normalizedEmail !== "";

    const orgNameValid = orgName.trim().length > 0;
    const firstNameValid = ownerFirstName !== "" && NO_SPACES.test(ownerFirstName);
    const lastNameValid = ownerLastName !== "" && NO_SPACES.test(ownerLastName);
    const udyamNumberValid = DOC_NUMBER_REGEX.test(udyamNumber.trim());
    const shopActNumberValid = DOC_NUMBER_REGEX.test(shopActNumber.trim());

    const filesValid =
        udyamFile && shopActFile &&
        ALLOWED_FILE_TYPES.includes(udyamFile.type) &&
        ALLOWED_FILE_TYPES.includes(shopActFile.type) &&
        udyamFile.size <= MAX_FILE_BYTES &&
        shopActFile.size <= MAX_FILE_BYTES;

    const formValid =
        orgNameValid && firstNameValid && lastNameValid &&
        emailValid && emailVerified &&
        udyamNumberValid && shopActNumberValid && filesValid;

    const handleEmailChange = (value) => {
        setOwnerEmail(value);
        const next = value.trim().toLowerCase();
        if (next !== otpSentTo) setOtpSentTo("");
        if (next !== verifiedEmail) setVerifiedEmail("");
    };

    const handleSendOtp = async () => {
        if (!emailValid || sendingOtp) return;
        setSendingOtp(true);
        try {
            await sendEmailVerificationOtp({ email: normalizedEmail });
            setOtpSentTo(normalizedEmail);
            setOtp("");
            setVerifiedEmail("");
            showNotification("OTP sent to your email.", "success");
        } catch (error) {
            showNotification(getApiErrorMessage(error, "Could not send OTP."), "error");
        } finally {
            setSendingOtp(false);
        }
    };

    const handleVerifyOtp = async () => {
        if (!otp || verifyingOtp) return;
        setVerifyingOtp(true);
        try {
            await verifyEmailOtp({ email: normalizedEmail, otp });
            setVerifiedEmail(normalizedEmail);
            showNotification("Email verified.", "success");
        } catch (error) {
            showNotification(getApiErrorMessage(error, "Invalid or expired OTP."), "error");
        } finally {
            setVerifyingOtp(false);
        }
    };

    const handleFileChange = (e, setter, label) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (!ALLOWED_FILE_TYPES.includes(file.type)) {
            showNotification(`${label}: only PDF, JPG or PNG files are allowed.`, "error");
            return;
        }
        if (file.size > MAX_FILE_BYTES) {
            showNotification(`${label}: file must be 2 MB or less.`, "error");
            return;
        }
        setter(file);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formValid || loading) return;
        setSubmitError("");
        run(async () => {
            const fd = new FormData();
            fd.append("orgName", orgName.trim());
            fd.append("ownerFirstName", ownerFirstName.trim());
            fd.append("ownerLastName", ownerLastName.trim());
            fd.append("ownerEmail", normalizedEmail);
            fd.append("udyamNumber", udyamNumber.trim());
            fd.append("shopActNumber", shopActNumber.trim());
            fd.append("udyamFile", udyamFile);
            fd.append("shopActFile", shopActFile);

            try {
                await registerOrganization(fd);
                window.gtag?.("event", "sign_up", { method: "company" });
                setSubmitted(true);
            } catch (error) {
                setSubmitError(getApiErrorMessage(error, "Could not submit registration."));
            }
        });
    };

    // ---------- SUCCESS ----------
    if (submitted) {
        return (
            <div className="login-page">
                <section className="login-brand-panel">
                    <div className="login-brand-content">
                        <div className="login-logo">HRStack</div>
                        <div className="login-brand-copy">
                            <span className="login-brand-eyebrow">Registration submitted</span>
                            <h1>
                                Awaiting
                                <span>approval.</span>
                            </h1>
                            <p>
                                Your company <strong>{orgName.trim()}</strong> has been submitted.
                                Our team will review it and email the owner a link to set the
                                password once it is approved.
                            </p>
                        </div>
                    </div>
                </section>
                <section className="login-form-panel">
                    <div className="login-card">
                        <div className="login-header">
                            <h2>Awaiting approval</h2>
                            <p>We'll email you when your company is approved.</p>
                        </div>
                        <Link
                            to="/login"
                            className="login-submit-btn"
                            style={{ display: "flex", textDecoration: "none" }}
                        >
                            Back to login
                        </Link>
                    </div>
                </section>
            </div>
        );
    }

    // ---------- FORM ----------
    return (
        <div className="login-page">
            {/* LEFT — brand panel (same as Login) */}
            <section className="login-brand-panel">
                <div className="login-brand-content">
                    <div className="login-logo">HRStack</div>
                    <div className="login-brand-copy">
                        <span className="login-brand-eyebrow">Company Registration</span>
                        <h1>
                            Register your company.
                            <span>Start using HRStack.</span>
                        </h1>
                        <p>
                            Submit your company and owner details along with your Udyam and
                            Shop Act documents. We verify the documents and email the owner
                            a link to set the password.
                        </p>
                    </div>
                </div>
            </section>

            {/* RIGHT — form */}
            <section className="login-form-panel">
                <form className="login-card" onSubmit={handleSubmit} noValidate>
                    <div className="login-header">
                        <h2>Register your company</h2>
                        <p>All fields required · PDF, JPG or PNG up to 2 MB per file.</p>
                    </div>

                    <div className="login-form">
                        {/* COMPANY */}
                        <div className="login-field">
                            <label htmlFor="orgName">Company name</label>
                            <input
                                id="orgName"
                                type="text"
                                value={orgName}
                                onChange={(e) => setOrgName(e.target.value)}
                                maxLength={200}
                                placeholder="e.g. Demo Active Co"
                            />
                        </div>

                        {/* OWNER NAME (two columns) */}
                        <div className="ro-row">
                            <div className="login-field">
                                <label htmlFor="ownerFirstName">First name</label>
                                <input
                                    id="ownerFirstName"
                                    type="text"
                                    value={ownerFirstName}
                                    onChange={(e) => setOwnerFirstName(e.target.value)}
                                    maxLength={100}
                                    placeholder="First name"
                                />
                                {ownerFirstName && !firstNameValid && (
                                    <p className="ro-invalid">No spaces allowed</p>
                                )}
                            </div>
                            <div className="login-field">
                                <label htmlFor="ownerLastName">Last name</label>
                                <input
                                    id="ownerLastName"
                                    type="text"
                                    value={ownerLastName}
                                    onChange={(e) => setOwnerLastName(e.target.value)}
                                    maxLength={100}
                                    placeholder="Last name"
                                />
                                {ownerLastName && !lastNameValid && (
                                    <p className="ro-invalid">No spaces allowed</p>
                                )}
                            </div>
                        </div>

                        {/* OWNER EMAIL + OTP */}
                        <div className="login-field">
                            <label htmlFor="ownerEmail">Owner email</label>
                            <input
                                id="ownerEmail"
                                type="email"
                                value={ownerEmail}
                                onChange={(e) => handleEmailChange(e.target.value)}
                                maxLength={255}
                                placeholder="owner@company.com"
                            />
                            {ownerEmail && !emailValid && (
                                <p className="ro-invalid">Enter a valid email address</p>
                            )}

                            {emailValid && !emailVerified && (
                                <div className="ro-otp-block">
                                    <button
                                        type="button"
                                        className="ro-otp-send"
                                        onClick={handleSendOtp}
                                        disabled={sendingOtp}
                                    >
                                        {sendingOtp ? "Sending..." : otpSent ? "Resend OTP" : "Send OTP"}
                                    </button>
                                    {otpSent && (
                                        <div className="ro-otp-row">
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={6}
                                                value={otp}
                                                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                                                placeholder="6-digit OTP"
                                                className="ro-otp-input"
                                                autoFocus
                                            />
                                            <button
                                                type="button"
                                                className="ro-otp-verify"
                                                onClick={handleVerifyOtp}
                                                disabled={verifyingOtp || otp.length !== 6}
                                            >
                                                {verifyingOtp ? "Verifying..." : "Verify"}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {emailVerified && (
                                <p className="ro-valid">✓ Email verified</p>
                            )}
                        </div>

                        <div className="ro-section-divider" />

                        {/* DOCUMENTS — 2 columns */}
                        <div className="ro-doc-grid">
                            <div className="ro-doc-card">
                                <div className="login-field">
                                    <label htmlFor="udyamNumber">Udyam number</label>
                                    <input
                                        id="udyamNumber"
                                        type="text"
                                        value={udyamNumber}
                                        onChange={(e) => setUdyamNumber(e.target.value)}
                                        maxLength={50}
                                        placeholder="UDYAM-XX-00-0000000"
                                    />
                                    {udyamNumber && !udyamNumberValid && (
                                        <p className="ro-invalid">3–50 chars · letters, digits, / or -</p>
                                    )}
                                </div>
                                <label className="ro-file-drop">
                                    <input
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        onChange={(e) => handleFileChange(e, setUdyamFile, "Udyam")}
                                        hidden
                                    />
                                    <span className="ro-file-drop-text">
                                        {udyamFile ? udyamFile.name : "Choose Udyam certificate"}
                                    </span>
                                    <span className="ro-file-drop-hint">PDF, JPG or PNG · ≤ 2 MB</span>
                                </label>
                            </div>

                            <div className="ro-doc-card">
                                <div className="login-field">
                                    <label htmlFor="shopActNumber">Shop Act number</label>
                                    <input
                                        id="shopActNumber"
                                        type="text"
                                        value={shopActNumber}
                                        onChange={(e) => setShopActNumber(e.target.value)}
                                        maxLength={50}
                                        placeholder="Shop Act number"
                                    />
                                    {shopActNumber && !shopActNumberValid && (
                                        <p className="ro-invalid">3–50 chars · letters, digits, / or -</p>
                                    )}
                                </div>
                                <label className="ro-file-drop">
                                    <input
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        onChange={(e) => handleFileChange(e, setShopActFile, "Shop Act")}
                                        hidden
                                    />
                                    <span className="ro-file-drop-text">
                                        {shopActFile ? shopActFile.name : "Choose Shop Act certificate"}
                                    </span>
                                    <span className="ro-file-drop-hint">PDF, JPG or PNG · ≤ 2 MB</span>
                                </label>
                            </div>
                        </div>

                        {submitError && <p className="ro-invalid">{submitError}</p>}

                        <button
                            type="submit"
                            className="login-submit-btn"
                            disabled={!formValid || loading}
                        >
                            {loading ? "Submitting..." : "Submit registration"}
                        </button>
                    </div>

                    <div className="login-register">
                        <span>Already have an account?</span>
                        <Link to="/login">Sign in</Link>
                    </div>
                </form>
            </section>
        </div>
    );
}

export default RegisterOrg;