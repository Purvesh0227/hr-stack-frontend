import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { FiBriefcase, FiEdit2, FiLock } from "react-icons/fi";

import Profile from "../../components/dashboard/Profile";
import NotificationSettings from "../../components/common/NotificationSettings";
import ChangePassword from "../../components/common/ChangePassword";
import TwoFactorSettings from "../../components/common/TwoFactorSettings";
import { useNotification } from "../../contexts/NotificationContext";
import {
    getMyOrganization,
    renameMyOrganization
} from "../../services/api";
import { getErrorMessage } from "../../utils/errorUtils";
import { formatPhoneNumber } from "../../utils/phoneFormatter";

import "../../styles/SecuritySettings.css";

function SettingsPage() {
    const {
        role,
        email,
        employee,
        adminProfile,
        loadingProfile,
        handleSaveOwnProfile,
        refreshAdminProfile
    } = useOutletContext();

    const { showNotification } = useNotification();

    // ---- Company admin: company name / code / status (TASK 2 — Option A) ----
    const [org, setOrg] = useState(null);
    const [companyName, setCompanyName] = useState("");
    const [loadingOrg, setLoadingOrg] = useState(role === "ADMIN");
    const [savingCompanyName, setSavingCompanyName] = useState(false);
    const [editingCompany, setEditingCompany] = useState(false);

    useEffect(() => {
        if (role !== "ADMIN") {
            setLoadingOrg(false);
            return;
        }
        setLoadingOrg(true);
        getMyOrganization()
            .then(({ data }) => {
                setOrg(data);
                setCompanyName(data?.name || "");
            })
            .catch((err) => {
                showNotification(
                    getErrorMessage(err, "Could not load company details."),
                    "error"
                );
            })
            .finally(() => setLoadingOrg(false));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [role]);

    const handleSaveCompanyName = async (e) => {
        e.preventDefault();
        const trimmed = companyName.trim();
        if (!trimmed) {
            showNotification("Company name is required.", "error");
            return;
        }
        if (trimmed === (org?.name || "")) {
            setEditingCompany(false);
            return;
        }

        setSavingCompanyName(true);
        try {
            const { data } = await renameMyOrganization(trimmed);
            setOrg(data);
            setCompanyName(data.name);
            localStorage.setItem("orgName", data.name);
            setEditingCompany(false);           // ← exit edit mode on success
            showNotification("Company name updated.", "success");
        } catch (err) {
            showNotification(
                getErrorMessage(err, "Could not update the company name."),
                "error"
            );
        } finally {
            setSavingCompanyName(false);
        }
    };

    const startEditingCompany = () => {
        setCompanyName(org?.name || "");
        setEditingCompany(true);
    };

    const cancelEditingCompany = () => {
        setCompanyName(org?.name || "");
        setEditingCompany(false);
    };

    return (
        <div className="settings-page">
            {/* ---- System admin: read-only Profile ---- */}
            {role === "SYSTEM_ADMIN" && employee && (
                <section className="security-settings-card">
                    <div className="security-settings-header">
                        <div className="security-settings-icon">
                            <FiLock />
                        </div>
                        <div className="security-settings-copy">
                            <h3>Profile</h3>
                            <p>Your system admin account details.</p>
                        </div>
                    </div>
                    <div className="security-settings-content">
                        <div className="profile-details-grid">
                            <div className="profile-field">
                                <span>Name</span>
                                <strong>
                                    {employee.firstName} {employee.lastName}
                                </strong>
                            </div>
                            <div className="profile-field">
                                <span>Email</span>
                                <strong>{employee.email}</strong>
                            </div>
                            <div className="profile-field">
                                <span>Mobile</span>
                                <strong>{formatPhoneNumber(employee.mobile) || "-"}</strong>
                            </div>
                            <div className="profile-field">
                                <span>Role</span>
                                <strong>System Admin</strong>
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* ---- Company admin: Company section (name editable) ---- */}
            {role === "ADMIN" && (
                <section className="security-settings-card">
                    <div className="security-settings-header">
                        <div className="security-settings-icon">
                            <FiBriefcase />
                        </div>
                        <div className="security-settings-copy">
                            <h3>Company</h3>
                            <p>Your company details.</p>
                        </div>
                        {org && !editingCompany && (
                            <button
                                type="button"
                                className="company-edit-btn"
                                onClick={startEditingCompany}
                                aria-label="Edit company name"
                                title="Edit company name"
                            >
                                <FiEdit2 size={16} />
                            </button>
                        )}
                    </div>

                    <div className="security-settings-content">
                        {loadingOrg ? (
                            <p className="company-loading">Loading…</p>
                        ) : !org ? (
                            <p className="company-loading">Company details are not available.</p>
                        ) : editingCompany ? (
                            <form className="company-form" onSubmit={handleSaveCompanyName}>
                                <div className="company-form-field">
                                    <label className="company-form-label" htmlFor="company-name-input">
                                        Company name
                                    </label>
                                    <input
                                        id="company-name-input"
                                        type="text"
                                        className="company-form-input"
                                        value={companyName}
                                        onChange={(e) => setCompanyName(e.target.value)}
                                        maxLength={200}
                                        required
                                        autoFocus
                                    />
                                </div>
                                <div className="company-form-actions">
                                    <button
                                        type="button"
                                        className="company-btn company-btn-ghost"
                                        onClick={cancelEditingCompany}
                                        disabled={savingCompanyName}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="company-btn company-btn-primary"
                                        disabled={
                                            savingCompanyName ||
                                            companyName.trim() === (org.name || "")
                                        }
                                    >
                                        {savingCompanyName ? "Saving…" : "Save changes"}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className="company-read-grid profile-details-grid">
                                <div className="profile-field">
                                    <span>Company name</span>
                                    <strong>{org.name || "-"}</strong>
                                </div>
                                <div className="profile-field">
                                    <span>Company code</span>
                                    <strong>{org.orgCode || "-"}</strong>
                                </div>
                                <div className="profile-field">
                                    <span>Status</span>
                                    <strong>{org.status || "-"}</strong>
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* ---- Password & Security ---- */}
            <section className="security-settings-card">
                <div className="security-settings-header">
                    <div className="security-settings-icon">
                        <FiLock />
                    </div>

                    <div className="security-settings-copy">
                        <h3>Password & Security</h3>
                        <p>
                            Manage your password and protect your
                            HR-Stack account.
                        </p>
                    </div>
                </div>

                <div className="security-settings-content">
                    <ChangePassword email={email} />
                    {role === "SYSTEM_ADMIN" ? (
                        <div className="two-factor-settings">
                            <p>
                                Two-factor login is always on for the system admin.
                            </p>
                        </div>
                    ) : (
                        <TwoFactorSettings />
                    )}
                </div>
            </section>

            {role !== "SYSTEM_ADMIN" && <NotificationSettings />}

            {role !== "SYSTEM_ADMIN" && (
                <Profile
                    role={role}
                    employee={employee}
                    adminProfile={role === "ADMIN" ? adminProfile : null}
                    loadingProfile={loadingProfile}
                    handleSaveOwnProfile={handleSaveOwnProfile}
                    refreshAdminProfile={refreshAdminProfile}
                />
            )}
        </div>
    );
}

export default SettingsPage;