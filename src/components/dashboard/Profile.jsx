import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Loader from "../Loader";
import {
    getEmployeeDocumentViewUrl,
    updateEmployeeProfilePhoto,
    getAdminProfile,
    getMyOrganization,
    renameMyOrganization
} from "../../services/api";
import PdfViewer from "../common/PdfViewer";
import EmployeeIdCard from "../common/EmployeeIdCard";
import { FiBriefcase, FiEdit2, FiEye } from "react-icons/fi";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { formatDate } from "../../utils/dateUtils";
import { formatPhoneNumber } from "../../utils/phoneFormatter";
import { useLocation, useNavigate } from "react-router-dom";
import { useNotification } from "../../contexts/NotificationContext";
import { getErrorMessage } from "../../utils/errorUtils";

function Profile({ role, employee, adminProfile, loadingProfile, handleSaveOwnProfile, refreshAdminProfile }) {
    const profile = role === "ADMIN" ? adminProfile : employee;

    const { showNotification } = useNotification();

    const [documents, setDocuments] = useState([]);
    const [loadingDocuments, setLoadingDocuments] = useState(false);

    const [showProfilePhoto, setShowProfilePhoto] = useState(false);
    const [selectedPhoto, setSelectedPhoto] = useState(null);
    const [previewPhotoUrl, setPreviewPhotoUrl] = useState(null);
    const [updatingProfilePhoto, setUpdatingProfilePhoto] = useState(false);
    const profilePhotoInputRef = useRef(null);

    const [savedProfilePhotoUrl, setSavedProfilePhotoUrl] = useState(profile?.profilePhotoUrl || null);
    const previousProfileIdRef = useRef(profile?.id);

    const [showIdCard, setShowIdCard] = useState(false);
    const idCardRef = useRef(null);
    const [downloadingIdCard, setDownloadingIdCard] = useState(false);

    const [isEditingDetails, setIsEditingDetails] = useState(false);
    const [editedFirstName, setEditedFirstName] = useState("");
    const [editedLastName, setEditedLastName] = useState("");
    const [editedMobile, setEditedMobile] = useState("");
    const [savingDetails, setSavingDetails] = useState(false);

    const [org, setOrg] = useState(null);
    const [companyName, setCompanyName] = useState("");
    const [editingCompany, setEditingCompany] = useState(false);
    const [savingCompanyName, setSavingCompanyName] = useState(false);

    const isSystemAdmin = role === "SYSTEM_ADMIN";
    const isCompanyAdmin = role === "ADMIN";

    const location = useLocation();
    const navigate = useNavigate();

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        if (params.get("openIdCard") === "true" && profile) {
            setShowIdCard(true);
            navigate(location.pathname, { replace: true });
        }
    }, [location.search, location.pathname, navigate, profile]);

    // Load company info for admin + employee
    useEffect(() => {
        if (isSystemAdmin) return;
        getMyOrganization()
            .then(({ data }) => {
                setOrg(data);
                setCompanyName(data?.name || "");
            })
            .catch(() => {
                // Ignore — company section just won't render
            });
    }, [isSystemAdmin]);

    // Load documents for admin + employee (system admin has none)
    useEffect(() => {
        if (isSystemAdmin || !profile?.id) return;
        const loadDocuments = async () => {
            setLoadingDocuments(true);
            try {
                const documentTypes = ["ID_PROOF", "ADDRESS_PROOF"];
                const loadedDocuments = [];
                for (const documentType of documentTypes) {
                    try {
                        const response = await getEmployeeDocumentViewUrl(profile.id, documentType);
                        if (response.data) loadedDocuments.push({ type: documentType, url: response.data });
                    } catch { /* ignore individual failures */ }
                }
                setDocuments(loadedDocuments);
            } catch (error) {
                console.error("Unable to load employee documents:", error);
            } finally {
                setLoadingDocuments(false);
            }
        };
        loadDocuments();
    }, [role, profile?.id, isSystemAdmin]);

    useEffect(() => {
        if (!profile?.id) return;
        if (previousProfileIdRef.current !== profile.id) {
            previousProfileIdRef.current = profile.id;
            setSavedProfilePhotoUrl(profile.profilePhotoUrl || null);
            return;
        }
        if (profile.profilePhotoUrl) setSavedProfilePhotoUrl(profile.profilePhotoUrl);
    }, [profile?.id, profile?.profilePhotoUrl]);

    useEffect(() => {
        return () => { if (previewPhotoUrl) URL.revokeObjectURL(previewPhotoUrl); };
    }, [previewPhotoUrl]);

    if (role === "ADMIN" && loadingProfile) {
        return (
            <div className="content-card">
                <h2>My Profile</h2>
                <Loader />
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="content-card">
                <h2>My Profile</h2>
                <p>Profile information not available.</p>
            </div>
        );
    }

    const fullName = `${profile.firstName || ""} ${profile.lastName || ""}`.trim();
    const canEditProfile = !isSystemAdmin;   // system admin is read-only

    const handleEdit = () => {
        if (!profile || !canEditProfile) return;
        setEditedFirstName(profile.firstName || "");
        setEditedLastName(profile.lastName || "");
        setEditedMobile(profile.mobile || "");
        setIsEditingDetails(true);
    };

    const handleCancelEdit = () => {
        setIsEditingDetails(false);
        setEditedFirstName("");
        setEditedLastName("");
        setEditedMobile("");
    };

    const handleProfilePhotoSelect = () => {
        if (!canEditProfile) return;
        if (updatingProfilePhoto || savingDetails || !profilePhotoInputRef.current) return;
        profilePhotoInputRef.current.click();
    };

    const handleProfilePhotoChange = (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        const allowedTypes = ["image/jpeg", "image/png"];
        if (!allowedTypes.includes(file.type)) {
            window.alert("Only JPG, JPEG and PNG images are allowed.");
            return;
        }

        const maxSize = 2 * 1024 * 1024;
        if (file.size > maxSize) {
            window.alert("Profile photo must not exceed 2 MB.");
            return;
        }

        if (previewPhotoUrl) URL.revokeObjectURL(previewPhotoUrl);
        const previewUrl = URL.createObjectURL(file);
        setSelectedPhoto(file);
        setPreviewPhotoUrl(previewUrl);
    };

    const handleSaveChanges = async () => {
        if (!profile || !canEditProfile) return;

        const firstName = editedFirstName.trim();
        const lastName = editedLastName.trim();
        const mobile = editedMobile.trim();

        if (isEditingDetails && (!firstName || !lastName || !mobile)) {
            window.alert("First name, last name and mobile number are required.");
            return;
        }

        const finalFirstName = isEditingDetails ? firstName : profile.firstName;
        const finalLastName = isEditingDetails ? lastName : profile.lastName;
        const finalMobile = isEditingDetails ? mobile : profile.mobile;

        setSavingDetails(true);

        try {
            if (isEditingDetails) {
                await handleSaveOwnProfile({ firstName: finalFirstName, lastName: finalLastName, mobile: finalMobile });
            }

            if (selectedPhoto) {
                setUpdatingProfilePhoto(true);
                await updateEmployeeProfilePhoto(profile.id, selectedPhoto);

                if (role === "ADMIN") {
                    let latestPhotoUrl = null;

                    if (typeof refreshAdminProfile === "function") {
                        try {
                            const refreshedProfile = await refreshAdminProfile();
                            if (refreshedProfile?.profilePhotoUrl) {
                                latestPhotoUrl = refreshedProfile.profilePhotoUrl;
                            } else if (refreshedProfile?.data?.profilePhotoUrl) {
                                latestPhotoUrl = refreshedProfile.data.profilePhotoUrl;
                            }
                        } catch (refreshError) {
                            console.error("Unable to refresh Admin profile:", refreshError);
                        }
                    }

                    if (!latestPhotoUrl && profile.email) {
                        try {
                            const response = await getAdminProfile(profile.email);
                            latestPhotoUrl = response.data?.profilePhotoUrl || null;
                        } catch (fetchError) {
                            console.error("Unable to fetch updated Admin profile:", fetchError);
                        }
                    }

                    if (latestPhotoUrl) {
                        setSavedProfilePhotoUrl(latestPhotoUrl);
                    } else if (previewPhotoUrl) {
                        setSavedProfilePhotoUrl(previewPhotoUrl);
                    }
                } else {
                    if (previewPhotoUrl) setSavedProfilePhotoUrl(previewPhotoUrl);
                }
            }

            setSelectedPhoto(null);
            setPreviewPhotoUrl(null);
            setIsEditingDetails(false);
            setEditedFirstName("");
            setEditedLastName("");
            setEditedMobile("");
            window.alert("Profile changes saved successfully.");
        } catch (error) {
            console.error("Profile save error:", error);
            window.alert(error.response?.data?.error || error.response?.data?.message || "Unable to save profile changes.");
        } finally {
            setSavingDetails(false);
            setUpdatingProfilePhoto(false);
        }
    };

    // ---- Company handlers (admin only) ----
    const startEditingCompany = () => {
        if (!isCompanyAdmin) return;
        setCompanyName(org?.name || "");
        setEditingCompany(true);
    };

    const cancelEditingCompany = () => {
        setCompanyName(org?.name || "");
        setEditingCompany(false);
    };

    const handleSaveCompanyName = async (e) => {
        e.preventDefault();
        if (!isCompanyAdmin) return;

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
            setEditingCompany(false);
            showNotification("Company name updated.", "success");
        } catch (err) {
            showNotification(getErrorMessage(err, "Could not update the company name."), "error");
        } finally {
            setSavingCompanyName(false);
        }
    };

    const handleDownloadIdCard = async () => {
        if (!idCardRef.current || downloadingIdCard) return;

        const frontElement = idCardRef.current.getFrontElement();
        const backElement = idCardRef.current.getBackElement();

        if (!frontElement || !backElement) {
            window.alert("Unable to generate ID card.");
            return;
        }
        setDownloadingIdCard(true);
        try {
            const captureOptions = { scale: 3, useCORS: true, backgroundColor: "#ffffff", logging: false };
            const frontCanvas = await html2canvas(frontElement, captureOptions);
            const backCanvas = await html2canvas(backElement, captureOptions);

            const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            const cardWidth = 85;
            const cardHeight = 130;
            const x = (pageWidth - cardWidth) / 2;
            const y = (pageHeight - cardHeight) / 2;

            pdf.addImage(frontCanvas.toDataURL("image/png"), "PNG", x, y, cardWidth, cardHeight);
            pdf.addPage();
            pdf.addImage(backCanvas.toDataURL("image/png"), "PNG", x, y, cardWidth, cardHeight);

            const employeeId = profile.empId || profile.id || "EMPLOYEE";
            const orgName = (localStorage.getItem("orgName") || "HR-STACK").replace(/\s+/g, "-");
            const roleLs = localStorage.getItem("role") || "";
            const brand = roleLs === "SYSTEM_ADMIN" ? "HR-STACK" : orgName;
            pdf.save(`${brand}-ID-CARD-${employeeId}.pdf`);
        } catch (error) {
            console.error("ID card download error:", error);
            window.alert("Unable to download ID card.");
        } finally {
            setDownloadingIdCard(false);
        }
    };

    const getDocumentName = (type) => {
        if (type === "ID_PROOF") return "Identity Proof";
        if (type === "ADDRESS_PROOF") return "Address Proof";
        return "Document";
    };

    const profilePhotoViewer = showProfilePhoto && (previewPhotoUrl || savedProfilePhotoUrl)
        ? createPortal(
            <div className="profile-photo-overlay" onClick={() => setShowProfilePhoto(false)}>
                <div className="profile-photo-modal" onClick={(event) => event.stopPropagation()}>
                    <button type="button" className="profile-photo-close" onClick={() => setShowProfilePhoto(false)} title="Close" aria-label="Close">✕</button>
                    <img src={previewPhotoUrl || savedProfilePhotoUrl} alt="Profile" className="profile-photo-large" />
                    <button type="button" className="profile-photo-replace-btn" onClick={handleProfilePhotoSelect} disabled={updatingProfilePhoto || savingDetails} title="Replace Photo" aria-label="Replace Photo">
                        {savingDetails ? "..." : <FiEdit2 size={20} />}
                    </button>
                </div>
            </div>,
            document.body
        )
        : null;

    return (
        <>
            <div className="content-card profile-page">
                <h2>My Profile</h2>

                {showIdCard && (
                    <div className="id-card-overlay" onClick={() => setShowIdCard(false)}>
                        <div onClick={(event) => event.stopPropagation()} className="id-card-panel">
                            <button
                                type="button"
                                onClick={() => setShowIdCard(false)}
                                className="id-card-close-btn"
                                title="Close"
                                aria-label="Close ID Card"
                            >×</button>
                            <EmployeeIdCard ref={idCardRef} employee={profile} />
                            <button
                                type="button"
                                onClick={handleDownloadIdCard}
                                disabled={downloadingIdCard}
                                className="id-card-download-btn"
                            >
                                {downloadingIdCard ? "Generating PDF..." : "Download ID Card"}
                            </button>
                        </div>
                    </div>
                )}

                {/* ---------- Header ---------- */}
                <div className="profile-header">
                    <div className="profile-photo-container">
                        <div className="profile-photo-wrapper">
                            {previewPhotoUrl ? (
                                <div
                                    className="profile-photo-clickable"
                                    onClick={() => setShowProfilePhoto(true)}
                                    title="View Photo"
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setShowProfilePhoto(true); } }}
                                >
                                    <img src={previewPhotoUrl} alt="Selected Profile" className="profile-photo" />
                                </div>
                            ) : savedProfilePhotoUrl ? (
                                <div
                                    className="profile-photo-clickable"
                                    onClick={() => setShowProfilePhoto(true)}
                                    title="View Photo"
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setShowProfilePhoto(true); } }}
                                >
                                    <img src={savedProfilePhotoUrl} alt="Profile" className="profile-photo" />
                                </div>
                            ) : (
                                <div
                                    className={`profile-photo-placeholder ${canEditProfile ? "profile-photo-upload-clickable" : ""}`}
                                    onClick={canEditProfile ? handleProfilePhotoSelect : undefined}
                                    title={canEditProfile ? "Upload Profile Photo" : "No photo"}
                                    role={canEditProfile ? "button" : undefined}
                                    tabIndex={canEditProfile ? 0 : undefined}
                                    onKeyDown={canEditProfile ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); handleProfilePhotoSelect(); } } : undefined}
                                >
                                    {fullName.charAt(0).toUpperCase() || "U"}
                                </div>
                            )}

                            {(savedProfilePhotoUrl || previewPhotoUrl) && (
                                <button
                                    type="button"
                                    className="profile-photo-view-btn"
                                    onClick={(event) => { event.stopPropagation(); setShowProfilePhoto(true); }}
                                    title="View Photo"
                                    aria-label="View Photo"
                                ><FiEye size={16} /></button>
                            )}

                            {canEditProfile && (
                                <input ref={profilePhotoInputRef} type="file" accept="image/jpeg,image/png" onChange={handleProfilePhotoChange} hidden />
                            )}
                        </div>
                    </div>

                    <div className="profile-header-info">
                        <h3>{fullName || "Employee"}</h3>
                        <p>{profile.role || "Employee"}</p>
                    </div>

                    <div>
                        <button type="button" onClick={() => setShowIdCard(true)} className="view-id-card-btn">
                            View ID Card
                        </button>
                    </div>
                </div>

                {/* ---------- Employee Details ---------- */}
                <div className="profile-section">
                    <div className="profile-section-header">
                        <h3>Employee Details</h3>
                        {canEditProfile && (
                            !isEditingDetails ? (
                                <button type="button" className="profile-edit-btn" onClick={handleEdit} title="Edit Employee Details" aria-label="Edit Employee Details">
                                    <FiEdit2 size={16} />
                                </button>
                            ) : (
                                <button type="button" className="profile-cancel-btn" onClick={handleCancelEdit} disabled={savingDetails}>Cancel</button>
                            )
                        )}
                    </div>

                    <div className="profile-details-grid">
                        <div className="profile-field">
                            <span>Employee ID</span>
                            <strong>{profile.empId || "-"}</strong>
                        </div>

                        <div className="profile-field">
                            <span>Name</span>
                            {isEditingDetails && canEditProfile ? (
                                <div className="profile-name-inputs">
                                    <input type="text" value={editedFirstName} onChange={(event) => setEditedFirstName(event.target.value)} placeholder="First Name" required />
                                    <input type="text" value={editedLastName} onChange={(event) => setEditedLastName(event.target.value)} placeholder="Last Name" required />
                                </div>
                            ) : (
                                <strong>{fullName || "-"}</strong>
                            )}
                        </div>

                        <div className="profile-field">
                            <span>Email</span>
                            <strong>{profile.email || "-"}</strong>
                        </div>

                        <div className="profile-field">
                            <span>Mobile</span>
                            {isEditingDetails && canEditProfile ? (
                                <input type="text" value={editedMobile} onChange={(event) => setEditedMobile(event.target.value)} placeholder="Mobile Number" maxLength="10" required />
                            ) : (
                                <strong>{formatPhoneNumber(profile.mobile) || "-"}</strong>
                            )}
                        </div>

                        <div className="profile-field">
                            <span>Role</span>
                            <strong>{profile.role || "-"}</strong>
                        </div>

                        <div className="profile-field">
                            <span>Joining Date</span>
                            <strong>{formatDate(profile.createdOn) || "-"}</strong>
                        </div>
                    </div>
                </div>

                {/* ---------- Save Changes (hidden for system admin) ---------- */}
                {canEditProfile && (
                    <div className="profile-save-row">
                        <button type="button" className="profile-save-btn" onClick={handleSaveChanges} disabled={savingDetails || updatingProfilePhoto}>
                            {savingDetails || updatingProfilePhoto ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                )}

                {/* ---------- Company (admin + employee) ---------- */}
                {!isSystemAdmin && org && (
                    <div className="profile-section">
                        <div className="profile-section-header">
                            <h3>Company</h3>
                            {isCompanyAdmin && !editingCompany && (
                                <button
                                    type="button"
                                    className="profile-edit-btn"
                                    onClick={startEditingCompany}
                                    title="Edit company name"
                                    aria-label="Edit company name"
                                >
                                    <FiEdit2 size={16} />
                                </button>
                            )}
                        </div>

                        {editingCompany ? (
                            <form className="company-form" onSubmit={handleSaveCompanyName}>
                                <div className="company-form-field">
                                    <label className="company-form-label" htmlFor="company-name-input">Company name</label>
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
                                    <button type="button" className="company-btn company-btn-ghost" onClick={cancelEditingCompany} disabled={savingCompanyName}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="company-btn company-btn-primary" disabled={savingCompanyName || companyName.trim() === (org.name || "")}>
                                        {savingCompanyName ? "Saving…" : "Save changes"}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className="profile-details-grid">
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
                )}

                {/* ---------- Uploaded Documents (not for system admin) ---------- */}
                {!isSystemAdmin && (
                    <div className="profile-section uploaded-documents-section">
                        <h3>Uploaded Documents</h3>

                        {documents.length > 0 ? (
                            <div className="uploaded-documents-list">
                                {documents.map((document) => (
                                    <div className="uploaded-document-wrapper" key={document.type}>
                                        <div className="uploaded-document-card">
                                            <div className="document-icon">📄</div>
                                            <div className="uploaded-document-info">
                                                <span>Uploaded Document</span>
                                                <strong>{getDocumentName(document.type)}</strong>
                                            </div>
                                        </div>

                                        <div className="document-inline-viewer" style={{ marginTop: "15px" }}>
                                            <div className="document-inline-content">
                                                <PdfViewer url={document.url} />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : !loadingDocuments ? (
                            <p>No documents uploaded.</p>
                        ) : null}
                    </div>
                )}

                {loadingDocuments && !isSystemAdmin && (
                    <div className="profile-section">
                        <Loader />
                    </div>
                )}
            </div>

            {profilePhotoViewer}
        </>
    );
}

export default Profile;