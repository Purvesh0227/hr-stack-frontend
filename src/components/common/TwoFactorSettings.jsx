import { useEffect, useState } from "react";
import API from "../../services/api";
import "../../styles/SecuritySettings.css";

/**
 * readOnly: for SYSTEM_ADMIN — the toggle is always ON and can't be changed.
 */
export default function TwoFactorSettings({ readOnly = false }) {
    const [enabled, setEnabled] = useState(readOnly);
    const [loading, setLoading] = useState(!readOnly);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        if (readOnly) {
            setEnabled(true);
            setLoading(false);
            return;
        }
        let active = true;

        API.get("/two-factor")
            .then((response) => {
                if (active) setEnabled(response.data.twoFactorEnabled);
            })
            .catch(() => {
                if (active) setMessage("Unable to load two-factor settings.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => { active = false; };
    }, [readOnly]);

    const handleToggle = async (event) => {
        if (readOnly) return;

        const nextValue = event.target.checked;
        setSaving(true);
        setMessage("");

        try {
            const response = await API.put("/two-factor", { enabled: nextValue });
            setEnabled(response.data.twoFactorEnabled);
            setMessage(
                nextValue
                    ? "Two-factor authentication enabled."
                    : "Two-factor authentication disabled."
            );
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Unable to update two-factor settings."
            );
        } finally {
            setSaving(false);
        }
    };

    const statusLabel = loading
        ? "Loading settings..."
        : readOnly
            ? "Always on"
            : enabled
                ? "Enabled"
                : "Disabled";

    return (
        <section className="two-factor-settings">
            <div className="two-factor-settings__header">
                <div>
                    <h3>Two-Factor Authentication</h3>
                    <p>
                        {readOnly
                            ? "Always required for the system admin and cannot be disabled."
                            : "Add an extra layer of security using an OTP sent to your registered email during login."}
                    </p>
                </div>
            </div>

            <label className={`two-factor-settings__toggle ${readOnly ? "two-factor-settings__toggle--locked" : ""}`}>
                <input
                    type="checkbox"
                    checked={enabled}
                    onChange={handleToggle}
                    disabled={loading || saving || readOnly}
                />
                <span>{statusLabel}</span>
            </label>

            {message && (
                <p role="status" aria-live="polite">{message}</p>
            )}
        </section>
    );
}