import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
    loginEmployee,
    verifyLoginOtp,
    resendLoginOtp,
    googleLogin
} from "../services/api";
import { Helmet } from "react-helmet-async";
import { useNotification } from "../contexts/NotificationContext";
import { FiEye, FiEyeOff, FiArrowRight } from "react-icons/fi";
import "../styles/global.css";
import useSubmitLock from "../hooks/useSubmitLock";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import { useTheme } from "../contexts/ThemeContext";
import { signIn } from '@choochmeque/tauri-plugin-google-auth-api';

import { ROLES, getHomePathForRole } from "../utils/roles";

import { consumePostLoginPath } from "../utils/postLoginRedirect";


const getErrorMessage = (error, fallback) => {
    const data = error.response?.data;
    if (data?.error) return data.error;
    if (data && typeof data === "object") {
        return Object.values(data)[0] || fallback;
    }
    return fallback;
};

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const isTauri = window.__TAURI__ !== undefined;


function Login() {
    const navigate = useNavigate();
    const { showNotification } = useNotification();

    
    const [step, setStep] = useState("credentials");

    const { theme } = useTheme();

    const [loginData, setLoginData] = useState({
        email: "",
        password: ""
    });
    const [showPassword, setShowPassword] = useState(false);

   
    const [mfaToken, setMfaToken] = useState("");
    const [maskedEmail, setMaskedEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [cooldown, setCooldown] = useState(0);

    const [loading, run] = useSubmitLock();

    const handleDesktopGoogleLogin = () =>
        run(async () => {
            try {
                const response = await signIn({
                    clientId: import.meta.env.VITE_GOOGLE_DESKTOP_CLIENT_ID,
                    clientSecret: import.meta.env.VITE_GOOGLE_DESKTOP_CLIENT_SECRET,
                    scopes: ['openid', 'email', 'profile'],
                });
                const res = await googleLogin(response.idToken);
                completeLogin(res.data);
            } catch (error) {
                showNotification(
                    getErrorMessage(error, "Google Desktop login failed."),
                    "error"
                );
            }
    });

    const handleChange = (e) => {
        setLoginData({
            ...loginData,
            [e.target.name]: e.target.value
        });
    };

    // Resend countdown
    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);

    // Back to the email+password form and forget everything about the OTP
    const resetToCredentials = () => {
        setStep("credentials");
        setMfaToken("");
        setMaskedEmail("");
        setOtp("");
        setCooldown(0);
        setLoginData((prev) => ({ ...prev, password: "" }));
    };

   
    const handleOtpError = (error, fallback) => {
        const message = getErrorMessage(error, fallback);
        showNotification(message, "error");
        if (/log in again/i.test(message)) {
            resetToCredentials();
        }
    };

    
    const completeLogin = (data) => {
        const { token, employee, organizationName, organizationStatus } = data;

        localStorage.setItem("token", token);
        localStorage.setItem("employee", JSON.stringify(employee));
        localStorage.setItem("email", employee.email);
        localStorage.setItem("role", employee.role);
        localStorage.setItem("orgName", organizationName ?? "");
        localStorage.setItem("orgStatus", organizationStatus ?? "");

        showNotification("Login Successful", "success");

        // System admin always goes to its own home; others return to the page they wanted
        const savedPath = consumePostLoginPath();
        navigate(
            employee.role === ROLES.SYSTEM_ADMIN
                ? getHomePathForRole(employee.role)
                : savedPath,
            { replace: true }
        );
    };

    // STEP 1: email + password
    const handleLogin = (e) => {
        e.preventDefault();
        run(async () => {
            try {
                const response = await loginEmployee(loginData);
                const data = response.data;

                if (data.mfaRequired) {
                    setMfaToken(data.mfaToken);
                    setMaskedEmail(data.maskedEmail);
                    setCooldown(data.resendAvailableInSeconds ?? 60);
                    setOtp("");
                    setLoginData((prev) => ({ ...prev, password: "" }));
                    setStep("otp");
                    showNotification("OTP sent to your email", "success");
                } else {
                    // 2FA is off on the server
                    completeLogin(data);
                }
            } catch (error) {
                showNotification(
                    getErrorMessage(error, "Invalid Credentials"),
                    "error"
                );
            }
        });
    };

    // STEP 2: verify OTP
    const handleVerify = (e) => {
        e.preventDefault();
        run(async () => {
            try {
                const response = await verifyLoginOtp({ mfaToken, otp });
                completeLogin(response.data);
            } catch (error) {
                setOtp("");
                handleOtpError(error, "Invalid or expired OTP.");
            }
        });
    };

    // Resend OTP
    const handleResend = () =>
        run(async () => {
            try {
                const response = await resendLoginOtp({ mfaToken });
                setCooldown(response.data.resendAvailableInSeconds ?? 60);
                setOtp("");
                showNotification("New OTP sent to your email", "success");
            } catch (error) {
                handleOtpError(error, "Could not resend OTP.");
            }
        });

    // Google sign-in (no OTP: Google already verified the user)
    const handleGoogleSuccess = (credentialResponse) =>
        run(async () => {
            try {
                const response = await googleLogin(credentialResponse.credential);
                completeLogin(response.data);
            } catch (error) {
                showNotification(
                    getErrorMessage(error, "Google sign-in failed."),
                    "error"
                );
            }
        });

    return (
        <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID || ""}>
             <Helmet>
                <title>Sign In - HRStack</title>
                <meta name="description" content="Sign in to HRStack to manage your employee dashboard, attendance, and payroll." />
                <meta property="og:title" content="Sign In - HRStack" />
                <meta property="og:description" content="Sign in to your HRStack employee dashboard." />
                <meta property="og:image" content="https://purvesh0227.github.io/hr-stack-frontend/icons/icon-512.png" />
            </Helmet>
            <div className="login-page">

                <section className="login-brand-panel">

                    <div className="login-brand-content">

                        <div className="login-logo">
                            HRStack
                        </div>

                        <div className="login-brand-copy">
                            <span className="login-brand-eyebrow">
                                Employee Management Platform
                            </span>

                            <h1>
                                Everything your team
                                <span> needs, in one place.</span>
                            </h1>

                            <p>
                                Manage employees, attendance, documents,
                                and payroll information from a single
                                secure workspace.
                            </p>
                        </div>
                    </div>

                </section>


                {/* =========================================
                    RIGHT LOGIN PANEL
                ========================================= */}

                <section className="login-form-panel">

                    <div className="login-card">

                        <div className="login-header">

                            <div className="login-mobile-logo">
                                HRStack
                            </div>

                            {step === "credentials" ? (
                                <>
                                    <h2>Welcome back</h2>
                                    <p>Sign in to continue to your account.</p>
                                </>
                            ) : (
                                <>
                                    <h2>Check your email</h2>
                                    <p>
                                        We sent a 6-digit OTP to {maskedEmail}.
                                        Valid for 5 minutes.
                                    </p>
                                </>
                            )}

                        </div>


                        {/* =====================
                            STEP 1: CREDENTIALS
                        ===================== */}

                        {step === "credentials" && (
                            <>
                                <form
                                    className="login-form"
                                    onSubmit={handleLogin}
                                >

                                    {/* EMAIL */}

                                    <div className="login-field">

                                        <label htmlFor="login-email">
                                            Email address
                                        </label>

                                        <input
                                            id="login-email"
                                            type="email"
                                            name="email"
                                            placeholder="you@example.com"
                                            value={loginData.email}
                                            onChange={handleChange}
                                            autoComplete="email"
                                            required
                                        />

                                    </div>


                                    {/* PASSWORD */}

                                    <div className="login-field">

                                        <div className="login-label-row">

                                            <label htmlFor="login-password">Password</label>
                                            <Link to="/forgot-password" className="login-forgot-link">Forgot Password?</Link>

                                        </div>

                                        <div className="login-password-wrapper">

                                            <input
                                                id="login-password"
                                                type={
                                                    showPassword
                                                        ? "text"
                                                        : "password"
                                                }
                                                name="password"
                                                placeholder="Enter your password"
                                                value={loginData.password}
                                                onChange={handleChange}
                                                autoComplete="current-password"
                                                required
                                            />

                                            <button
                                                type="button"
                                                className="login-password-toggle"
                                                onClick={() =>
                                                    setShowPassword(
                                                        (prev) => !prev
                                                    )
                                                }
                                                aria-label={
                                                    showPassword
                                                        ? "Hide password"
                                                        : "Show password"
                                                }
                                            >
                                                {showPassword ? (
                                                    <FiEyeOff size={17} />
                                                ) : (
                                                    <FiEye size={17} />
                                                )}
                                            </button>

                                        </div>

                                    </div>


                                    {/* LOGIN BUTTON */}

                                    <button type="submit" className="login-submit-btn" disabled={loading}>
                                        <span>{loading ? "Signing in..." : "Sign in"}</span>
                                        <FiArrowRight size={17} />
                                    </button>

                                </form>


                                {/* GOOGLE SIGN-IN */}

                                                                {GOOGLE_CLIENT_ID && (
                                    <div className="login-google">

                                        <div className="login-divider">
                                            <span>or</span>
                                        </div>

                                        {isTauri ? (
                                            <button
                                                type="button"
                                                className="login-submit-btn"
                                                onClick={handleDesktopGoogleLogin}
                                                disabled={loading}
                                            >
                                                <span>Sign in with Google (Desktop)</span>
                                            </button>
                                        ) : (
                                            <GoogleLogin
                                                key={theme}
                                                onSuccess={handleGoogleSuccess}
                                                onError={() =>
                                                    showNotification("Google sign-in failed.", "error")
                                                }
                                                theme={theme === "dark" ? "filled_black" : "outline"}
                                                size="large"
                                                shape="rectangular"
                                                text="signin_with"
                                                width="320"
                                            />
                                        )}

                                    </div>
                                )}
                            </>
                        )}


                        {/* =====================
                            STEP 2: OTP
                        ===================== */}

                        {step === "otp" && (
                            <form
                                className="login-form"
                                onSubmit={handleVerify}
                            >

                                <div className="login-field">
                                    <label htmlFor="login-otp">6-digit OTP</label>
                                    <input
                                        id="login-otp"
                                        type="text"
                                        inputMode="numeric"
                                        placeholder="123456"
                                        value={otp}
                                        onChange={(e) =>
                                            setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                                        }
                                        autoComplete="one-time-code"
                                        autoFocus
                                        required
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className="login-submit-btn"
                                    disabled={loading || otp.length !== 6}
                                >
                                    <span>{loading ? "Verifying..." : "Verify & Sign in"}</span>
                                    <FiArrowRight size={17} />
                                </button>

                                <button
                                    type="button"
                                    className="login-forgot-link"
                                    onClick={handleResend}
                                    disabled={loading || cooldown > 0}
                                >
                                    {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
                                </button>

                            </form>
                        )}


                        {/* FOOTER LINK */}

                        <div className="login-register">

                            {step === "credentials" ? (
                                <div className="login-register" style={{ flexDirection: "column", alignItems: "center", gap: 6 }}>
                                    <span>New employee? Ask your admin for an invite link.</span>
                                    <span>New company? <Link to="/register-org">Register your company</Link></span>
                                </div>
                 
                                ) : (
                                <button
                                    type="button"
                                    className="login-forgot-link"
                                    onClick={resetToCredentials}
                                >
                                    Back to login
                                </button>
                            )}

                        </div>
                            <div style={{ textAlign: "center", marginTop: "30px", fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.8" }}>
                            By signing in, you agree to our{" "}
                            <Link to="/privacy-policy" style={{ color: "var(--text-primary)", textDecoration: "underline", fontWeight: "600" }}>
                                Privacy Policy
                            </Link>.
                            <br />
                            Need help? Visit our{" "}
                            <Link to="/help" style={{ color: "var(--text-primary)", textDecoration: "underline", fontWeight: "600" }}>
                                Help Center
                            </Link>.
                        </div>

                    </div>

                </section>

            </div>
        </GoogleOAuthProvider>
    );
}

export default Login;