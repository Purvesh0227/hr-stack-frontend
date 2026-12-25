
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Loader from "../Loader";
import {
    getEmployeeDocumentViewUrl,
    updateEmployeeProfilePhoto,
    getAdminProfile,
    getMyOrganization,
    renameMyOrganization,
    updatePersonalProfile,
    requestSensitiveChange,
     getBrandingUploadUrl,
    uploadBrandingLogo,
    saveBranding,
    removeBrandingLogo
} from "../../services/api";

import { useBranding } from "../../contexts/BrandingContext";
import PdfViewer from "../common/PdfViewer";
import EmployeeIdCard from "../common/EmployeeIdCard";
import { FiEdit2, FiEye, FiMinus, FiPlus } from "react-icons/fi";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { formatDate } from "../../utils/dateUtils";
import { formatPhoneNumber } from "../../utils/phoneFormatter";
import { useLocation, useNavigate } from "react-router-dom";
import { useNotification } from "../../contexts/NotificationContext";
import { getErrorMessage } from "../../utils/errorUtils";

function Profile({
    role,
    employee,
    adminProfile,
    loadingProfile,
    handleSaveOwnProfile,
    refreshAdminProfile
}) {
    const profile = role === "ADMIN" ? adminProfile : employee;

    const { showNotification } = useNotification();

    const [documents, setDocuments] = useState([]);
    const [loadingDocuments, setLoadingDocuments] = useState(false);

    const [showProfilePhoto, setShowProfilePhoto] = useState(false);
    const [selectedPhoto, setSelectedPhoto] = useState(null);
    const [previewPhotoUrl, setPreviewPhotoUrl] = useState(null);
    const [updatingProfilePhoto, setUpdatingProfilePhoto] = useState(false);
    const profilePhotoInputRef = useRef(null);

    const [savedProfilePhotoUrl, setSavedProfilePhotoUrl] = useState(
        profile?.profilePhotoUrl || null
    );
    const previousProfileIdRef = useRef(profile?.id);

    const [showIdCard, setShowIdCard] = useState(false);
    const idCardRef = useRef(null);
    const [downloadingIdCard, setDownloadingIdCard] = useState(false);

    const [isEditingDetails, setIsEditingDetails] = useState(false);
    const [editedFirstName, setEditedFirstName] = useState("");
    const [editedLastName, setEditedLastName] = useState("");
    const [editedMobile, setEditedMobile] = useState("");
    const [savingDetails, setSavingDetails] = useState(false);

    // Personal and contact information
    const [showPersonal, setShowPersonal] = useState(false);
    const [showBank, setShowBank] = useState(false);
    const [showCompanyBranding, setShowCompanyBranding] = useState(false);
    const [editingPersonal, setEditingPersonal] = useState(false);

    const [address, setAddress] = useState("");
    const [emName, setEmName] = useState("");
    const [emPhone, setEmPhone] = useState("");
    const [savingPersonal, setSavingPersonal] = useState(false);
    const [editingSensitiveDetails, setEditingSensitiveDetails] = useState(false);
    const [sensitiveValues, setSensitiveValues] = useState({});
    const [savingSensitiveChange, setSavingSensitiveChange] = useState(false);

    // Company information
    const [org, setOrg] = useState(null);
    const [companyName, setCompanyName] = useState("");
    const [editingCompany, setEditingCompany] = useState(false);
    const [savingCompanyName, setSavingCompanyName] = useState(false);

    const { refreshBranding } = useBranding();
    const [brandingColor, setBrandingColor] = useState("#2563EB");
    const [brandingLogoPreview, setBrandingLogoPreview] = useState(null);
    const [savingBranding, setSavingBranding] = useState(false);
    const [uploadingBrandingLogo, setUploadingBrandingLogo] = useState(false);
    const [removingBrandingLogo, setRemovingBrandingLogo] = useState(false);

    const isSystemAdmin = role === "SYSTEM_ADMIN";
    const isCompanyAdmin = role === "ADMIN";
    const canEditProfile = !isSystemAdmin;

    const location = useLocation();
    const navigate = useNavigate();

    // Open ID card when requested through URL
    useEffect(() => {
        const params = new URLSearchParams(location.search);

        if (params.get("openIdCard") === "true" && profile) {
            setShowIdCard(true);
            navigate(location.pathname, { replace: true });
        }
    }, [location.search, location.pathname, navigate, profile]);


    useEffect(() => {
        if (org?.primaryColor) setBrandingColor(org.primaryColor);
    }, [org?.primaryColor]);


    // Load company information for admin and employee
    useEffect(() => {
        if (isSystemAdmin) return;

        let cancelled = false;

        const loadOrganization = async () => {
            try {
                const { data } = await getMyOrganization();

                if (!cancelled) {
                    setOrg(data);
                    setCompanyName(data?.name || "");
                }
            } catch {
                // Company information is optional.
            }
        };

        loadOrganization();

        return () => {
            cancelled = true;
        };
    }, [isSystemAdmin]);

    // Load employee documents
    useEffect(() => {
        if (isSystemAdmin || !profile?.id) {
            setDocuments([]);
            return;
        }

        let cancelled = false;

        const loadDocuments = async () => {
            setLoadingDocuments(true);

            try {
                const documentTypes = ["ID_PROOF", "ADDRESS_PROOF"];
                const loadedDocuments = [];

                for (const documentType of documentTypes) {
                    try {
                        const response = await getEmployeeDocumentViewUrl(
                            profile.id,
                            documentType
                        );

                        if (response.data) {
                            loadedDocuments.push({
                                type: documentType,
                                url: response.data
                            });
                        }
                    } catch {
                        // An unavailable document should not block other documents.
                    }
                }

                if (!cancelled) {
                    setDocuments(loadedDocuments);
                }
            } catch (error) {
                console.error("Unable to load employee documents:", error);
            } finally {
                if (!cancelled) {
                    setLoadingDocuments(false);
                }
            }
        };

        loadDocuments();

        return () => {
            cancelled = true;
        };
    }, [profile?.id, isSystemAdmin]);

    // Keep profile photo synchronized with the current profile
    useEffect(() => {
        if (!profile?.id) return;

        if (previousProfileIdRef.current !== profile.id) {
            previousProfileIdRef.current = profile.id;
            setSavedProfilePhotoUrl(profile.profilePhotoUrl || null);
            return;
        }

        if (profile.profilePhotoUrl) {
            setSavedProfilePhotoUrl(profile.profilePhotoUrl);
        }
    }, [profile?.id, profile?.profilePhotoUrl]);

    // Revoke temporary preview URLs when they are replaced or removed
    useEffect(() => {
        return () => {
            if (previewPhotoUrl) {
                URL.revokeObjectURL(previewPhotoUrl);
            }
        };
    }, [previewPhotoUrl]);

    // Synchronize personal information when profile data changes
    useEffect(() => {
        if (!profile) return;

        setAddress(profile.address || "");
        setEmName(profile.emergencyContactName || "");
        setEmPhone(profile.emergencyContactPhone || "");
    }, [
        profile?.id,
        profile?.address,
        profile?.emergencyContactName,
        profile?.emergencyContactPhone
    ]);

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

    // Employee details editing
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

    // Profile photo handling
    const handleProfilePhotoSelect = () => {
        if (!canEditProfile) return;

        if (
            updatingProfilePhoto ||
            savingDetails ||
            !profilePhotoInputRef.current
        ) {
            return;
        }

        profilePhotoInputRef.current.click();
    };

    const handleProfilePhotoChange = (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";

        if (!file) return;

        const allowedTypes = ["image/jpeg", "image/png"];

        if (!allowedTypes.includes(file.type)) {
            showNotification("Only JPG, JPEG and PNG images are allowed.", "error");
            return;
        }

        const maxSize = 2 * 1024 * 1024;

        if (file.size > maxSize) {
            showNotification("Profile photo must not exceed 2 MB.", "error");
            return;
        }

        if (previewPhotoUrl) {
            URL.revokeObjectURL(previewPhotoUrl);
        }

        const previewUrl = URL.createObjectURL(file);

        setSelectedPhoto(file);
        setPreviewPhotoUrl(previewUrl);
    };

    // Save employee details and profile photo
    const handleSaveChanges = async () => {
        if (!profile || !canEditProfile) return;

        const firstName = editedFirstName.trim();
        const lastName = editedLastName.trim();
        const mobile = editedMobile.trim();

        if (isEditingDetails && (!firstName || !lastName || !mobile)) {
            showNotification(
                "First name, last name and mobile number are required.",
                "error"
            );
            return;
        }

        const finalFirstName = isEditingDetails
            ? firstName
            : profile.firstName;

        const finalLastName = isEditingDetails
            ? lastName
            : profile.lastName;

        const finalMobile = isEditingDetails
            ? mobile
            : profile.mobile;

        setSavingDetails(true);

        try {
            if (isEditingDetails) {
                await handleSaveOwnProfile({
                    firstName: finalFirstName,
                    lastName: finalLastName,
                    mobile: finalMobile
                });
            }

            if (selectedPhoto) {
                setUpdatingProfilePhoto(true);

                await updateEmployeeProfilePhoto(
                    profile.id,
                    selectedPhoto
                );

                if (role === "ADMIN") {
                    let latestPhotoUrl = null;

                    if (typeof refreshAdminProfile === "function") {
                        try {
                            const refreshedProfile =
                                await refreshAdminProfile();

                            latestPhotoUrl =
                                refreshedProfile?.profilePhotoUrl ||
                                refreshedProfile?.data?.profilePhotoUrl ||
                                null;
                        } catch (refreshError) {
                            console.error(
                                "Unable to refresh Admin profile:",
                                refreshError
                            );
                        }
                    }

                    if (!latestPhotoUrl && profile.email) {
                        try {
                            const response = await getAdminProfile(
                                profile.email
                            );

                            latestPhotoUrl =
                                response.data?.profilePhotoUrl || null;
                        } catch (fetchError) {
                            console.error(
                                "Unable to fetch updated Admin profile:",
                                fetchError
                            );
                        }
                    }

                    if (latestPhotoUrl) {
                        setSavedProfilePhotoUrl(latestPhotoUrl);
                    } else if (previewPhotoUrl) {
                        setSavedProfilePhotoUrl(previewPhotoUrl);
                    }
                } else if (previewPhotoUrl) {
                    setSavedProfilePhotoUrl(previewPhotoUrl);
                }
            }

            setSelectedPhoto(null);
            setPreviewPhotoUrl(null);
            setIsEditingDetails(false);
            setEditedFirstName("");
            setEditedLastName("");
            setEditedMobile("");

            showNotification("Profile changes saved successfully.", "success");
        } catch (error) {
            console.error("Profile save error:", error);

            showNotification(
                getErrorMessage(error, "Unable to save profile changes."),
                "error"
            );
        } finally {
            setSavingDetails(false);
            setUpdatingProfilePhoto(false);
        }
    };

    const handleBrandingLogoSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/png", "image/jpeg"].includes(file.type)) {
        showNotification("Logo must be PNG or JPG.", "error");
        return;
    }
    if (file.size > 1024 * 1024) {
        showNotification("Logo must not exceed 1 MB.", "error");
        return;
    }

    setUploadingBrandingLogo(true);
    try {
        const { data } = await getBrandingUploadUrl(file.name, file.type);
        await uploadBrandingLogo(data.uploadUrl, file);
        setBrandingLogoPreview(URL.createObjectURL(file));
        showNotification("Logo uploaded. Click Save Branding to apply.", "success");
    } catch (error) {
        showNotification(getErrorMessage(error, "Unable to upload logo."), "error");
    } finally {
        setUploadingBrandingLogo(false);
    }
};

const handleSaveBranding = async () => {
    if (!/^#[0-9A-Fa-f]{6}$/.test(brandingColor)) {
        showNotification("Pick a valid hex colour.", "error");
        return;
    }
    setSavingBranding(true);
    try {
        await saveBranding(brandingColor.toUpperCase());
        await refreshBranding();
        if (typeof refreshAdminProfile === "function") await refreshAdminProfile();
        setBrandingLogoPreview(null);
        showNotification("Branding saved.", "success");
    } catch (error) {
        showNotification(getErrorMessage(error, "Unable to save branding."), "error");
    } finally {
        setSavingBranding(false);
    }
};

    const handleRemoveBrandingLogo = async () => {
        if (!window.confirm("Remove the company logo?")) return;
        setRemovingBrandingLogo(true);
        try {
            await removeBrandingLogo();
            await refreshBranding();
            setBrandingLogoPreview(null);
            showNotification("Logo removed.", "success");
        } catch (error) {
            showNotification(getErrorMessage(error, "Unable to remove logo."), "error");
        } finally {
            setRemovingBrandingLogo(false);
        }
    };

    // Save personal and contact information
    const handleSavePersonal = async () => {
        if (!canEditProfile || savingPersonal) return;

        setSavingPersonal(true);

        try {
            await updatePersonalProfile({
                address: address.trim(),
                emergencyContactName: emName.trim(),
                emergencyContactPhone: emPhone.trim()
            });

            // Refresh the current profile data through the existing callback.
            if (typeof handleSaveOwnProfile === "function") {
                await handleSaveOwnProfile({
                    firstName: profile.firstName,
                    lastName: profile.lastName,
                    mobile: profile.mobile
                });
            }

            showNotification(
                "Personal information updated.",
                "success"
            );

            setEditingPersonal(false);
        } catch (error) {
            showNotification(
                getErrorMessage(error, "Failed to update personal information."),
                "error"
            );
        } finally {
            setSavingPersonal(false);
        }
    };

    const startEditingPersonal = () => {
        setAddress(profile.address || "");
        setEmName(profile.emergencyContactName || "");
        setEmPhone(profile.emergencyContactPhone || "");
        setShowPersonal(true);
        setEditingPersonal(true);
    };

    const cancelEditingPersonal = () => {
        setAddress(profile.address || "");
        setEmName(profile.emergencyContactName || "");
        setEmPhone(profile.emergencyContactPhone || "");
        setEditingPersonal(false);
    };

    const sensitiveProfileFields = [
        { key: "panNumber", label: "PAN Number" },
        { key: "bankName", label: "Bank Name" },
        { key: "bankAccountNumber", label: "Account Number" },
        { key: "bankIfscCode", label: "IFSC Code" }
    ];

    const startEditingSensitiveDetails = () => {
        setSensitiveValues(
            Object.fromEntries(
                sensitiveProfileFields.map(({ key }) => [
                    key,
                    profile[key] || ""
                ])
            )
        );
        setShowBank(true);
        setEditingSensitiveDetails(true);
    };

    const cancelEditingSensitiveDetails = () => {
        setSensitiveValues({});
        setEditingSensitiveDetails(false);
    };

    const hasSensitiveChanges = sensitiveProfileFields.some(({ key }) =>
        (sensitiveValues[key] || "").trim() !== (profile[key] || "").trim()
    );

    // Submit requests for all changed sensitive fields for admin approval.
    const handleRequestSensitiveChanges = async () => {
        if (!canEditProfile || savingSensitiveChange) return false;

        const changes = sensitiveProfileFields.filter(({ key }) => {
            const currentValue = profile[key] || "";
            return (sensitiveValues[key] || "").trim() !== currentValue.trim();
        });

        if (changes.some(({ key }) => !(sensitiveValues[key] || "").trim())) {
            showNotification("Changed fields cannot be empty.", "error");
            return false;
        }

        if (changes.length === 0) return false;

        setSavingSensitiveChange(true);
        try {
            for (let index = 0; index < changes.length; index += 1) {
                const { key, label } = changes[index];
                try {
                    await requestSensitiveChange({
                        fieldName: key,
                        newValue: sensitiveValues[key].trim()
                    });
                } catch (error) {
                    const submittedCount = index;
                    if (submittedCount > 0) {
                        setSensitiveValues((current) => {
                            const next = { ...current };
                            changes.slice(0, submittedCount).forEach(
                                ({ key: submittedKey }) => {
                                    next[submittedKey] = profile[submittedKey] || "";
                                }
                            );
                            return next;
                        });
                    }
                    showNotification(
                        submittedCount > 0
                            ? `${submittedCount} change request(s) submitted. Could not submit ${label}: ${getErrorMessage(error, "Please try again.")}`
                            : getErrorMessage(
                                error,
                                `Could not submit the ${label} change request.`
                            ),
                        "error"
                    );
                    return false;
                }
            }

            showNotification(
                changes.length === 1
                    ? "Change request submitted for approval."
                    : "Change requests submitted for approval.",
                "success"
            );
            setSensitiveValues({});
            setEditingSensitiveDetails(false);
            return true;
        } finally {
            setSavingSensitiveChange(false);
        }
    };

    // Company handlers
    const startEditingCompany = () => {
        if (!isCompanyAdmin) return;

        setCompanyName(org?.name || "");
        setShowCompanyBranding(true);
        setEditingCompany(true);
    };

    const cancelEditingCompany = () => {
        setCompanyName(org?.name || "");
        setEditingCompany(false);
    };

    const handleSaveCompanyName = async (event) => {
        event.preventDefault();

        if (!isCompanyAdmin || savingCompanyName) return;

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

            showNotification(
                "Company name updated.",
                "success"
            );
        } catch (error) {
            showNotification(
                getErrorMessage(
                    error,
                    "Could not update the company name."
                ),
                "error"
            );
        } finally {
            setSavingCompanyName(false);
        }
    };

    // Download employee ID card as PDF
    const handleDownloadIdCard = async () => {
        if (!idCardRef.current || downloadingIdCard) return;

        const frontElement = idCardRef.current.getFrontElement();
        const backElement = idCardRef.current.getBackElement();

        if (!frontElement || !backElement) {
            showNotification("Unable to generate ID card.", "error");
            return;
        }

        setDownloadingIdCard(true);

        try {
            const captureOptions = {
                scale: 3,
                useCORS: true,
                backgroundColor: "#ffffff",
                logging: false
            };

            const frontCanvas = await html2canvas(
                frontElement,
                captureOptions
            );

            const backCanvas = await html2canvas(
                backElement,
                captureOptions
            );

            const pdf = new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: "a4"
            });

            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();

            const cardWidth = 85;
            const cardHeight = 130;

            const x = (pageWidth - cardWidth) / 2;
            const y = (pageHeight - cardHeight) / 2;

            pdf.addImage(
                frontCanvas.toDataURL("image/png"),
                "PNG",
                x,
                y,
                cardWidth,
                cardHeight
            );

            pdf.addPage();

            pdf.addImage(
                backCanvas.toDataURL("image/png"),
                "PNG",
                x,
                y,
                cardWidth,
                cardHeight
            );

            const employeeId =
                profile.empId || profile.id || "EMPLOYEE";

            const orgName = (
                localStorage.getItem("orgName") || "HR-STACK"
            ).replace(/\s+/g, "-");

            const roleLs = localStorage.getItem("role") || "";

            const brand =
                roleLs === "SYSTEM_ADMIN" ? "HR-STACK" : orgName;

            pdf.save(
                `${brand}-ID-CARD-${employeeId}.pdf`
            );
        } catch (error) {
            console.error("ID card download error:", error);
            showNotification("Unable to download ID card.", "error");
        } finally {
            setDownloadingIdCard(false);
        }
    };

    const getDocumentName = (type) => {
        if (type === "ID_PROOF") return "Identity Proof";
        if (type === "ADDRESS_PROOF") return "Address Proof";

        return "Document";
    };

    const profilePhotoViewer =
        showProfilePhoto &&
        (previewPhotoUrl || savedProfilePhotoUrl)
            ? createPortal(
                <div
                    className="profile-photo-overlay"
                    onClick={() => setShowProfilePhoto(false)}
                >
                    <div
                        className="profile-photo-modal"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <button
                            type="button"
                            className="profile-photo-close"
                            onClick={() => setShowProfilePhoto(false)}
                            title="Close"
                            aria-label="Close"
                        >
                            ✕
                        </button>

                        <img
                            src={previewPhotoUrl || savedProfilePhotoUrl}
                            alt="Profile"
                            className="profile-photo-large"
                        />

                        <button
                            type="button"
                            className="profile-photo-replace-btn"
                            onClick={handleProfilePhotoSelect}
                            disabled={updatingProfilePhoto || savingDetails}
                            title="Replace Photo"
                            aria-label="Replace Photo"
                        >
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

                {/* ID Card */}
                {showIdCard && (
                    <div
                        className="id-card-overlay"
                        onClick={() => setShowIdCard(false)}
                    >
                        <div
                            onClick={(event) => event.stopPropagation()}
                            className="id-card-panel"
                        >
                            <button
                                type="button"
                                onClick={() => setShowIdCard(false)}
                                className="id-card-close-btn"
                                title="Close"
                                aria-label="Close ID Card"
                            >
                                ×
                            </button>

                            <EmployeeIdCard
                                ref={idCardRef}
                                employee={profile}
                            />

                            <button
                                type="button"
                                onClick={handleDownloadIdCard}
                                disabled={downloadingIdCard}
                                className="id-card-download-btn"
                            >
                                {downloadingIdCard
                                    ? "Generating PDF..."
                                    : "Download ID Card"}
                            </button>
                        </div>
                    </div>
                )}

                {/* Profile Header */}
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
                                    onKeyDown={(event) => {
                                        if (
                                            event.key === "Enter" ||
                                            event.key === " "
                                        ) {
                                            event.preventDefault();
                                            setShowProfilePhoto(true);
                                        }
                                    }}
                                >
                                    <img
                                        src={previewPhotoUrl}
                                        alt="Selected Profile"
                                        className="profile-photo"
                                    />
                                </div>
                            ) : savedProfilePhotoUrl ? (
                                <div
                                    className="profile-photo-clickable"
                                    onClick={() => setShowProfilePhoto(true)}
                                    title="View Photo"
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(event) => {
                                        if (
                                            event.key === "Enter" ||
                                            event.key === " "
                                        ) {
                                            event.preventDefault();
                                            setShowProfilePhoto(true);
                                        }
                                    }}
                                >
                                    <img
                                        src={savedProfilePhotoUrl}
                                        alt="Profile"
                                        className="profile-photo"
                                    />
                                </div>
                            ) : (
                                <div
                                    className={`profile-photo-placeholder ${
                                        canEditProfile
                                            ? "profile-photo-upload-clickable"
                                            : ""
                                    }`}
                                    onClick={
                                        canEditProfile
                                            ? handleProfilePhotoSelect
                                            : undefined
                                    }
                                    title={
                                        canEditProfile
                                            ? "Upload Profile Photo"
                                            : "No photo"
                                    }
                                    role={
                                        canEditProfile ? "button" : undefined
                                    }
                                    tabIndex={
                                        canEditProfile ? 0 : undefined
                                    }
                                    onKeyDown={
                                        canEditProfile
                                            ? (event) => {
                                                if (
                                                    event.key === "Enter" ||
                                                    event.key === " "
                                                ) {
                                                    event.preventDefault();
                                                    handleProfilePhotoSelect();
                                                }
                                            }
                                            : undefined
                                    }
                                >
                                    {fullName.charAt(0).toUpperCase() || "U"}
                                </div>
                            )}

                            {(savedProfilePhotoUrl || previewPhotoUrl) && (
                                <button
                                    type="button"
                                    className="profile-photo-view-btn"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        setShowProfilePhoto(true);
                                    }}
                                    title="View Photo"
                                    aria-label="View Photo"
                                >
                                    <FiEye size={16} />
                                </button>
                            )}

                            {canEditProfile && (
                                <input
                                    ref={profilePhotoInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png"
                                    onChange={handleProfilePhotoChange}
                                    hidden
                                />
                            )}
                        </div>
                    </div>

                    <div className="profile-header-info">
                        <h3>{fullName || "Employee"}</h3>
                        <p>{profile.role || "Employee"}</p>
                    </div>

                    <div>
                        <button
                            type="button"
                            onClick={() => setShowIdCard(true)}
                            className="view-id-card-btn"
                        >
                            View ID Card
                        </button>
                    </div>
                </div>

                {/* Employee Details */}
                <div className="profile-section">
                    <div className="profile-section-header">
                        <h3>Employee Details</h3>

                        {canEditProfile && (
                            !isEditingDetails ? (
                                <button
                                    type="button"
                                    className="profile-edit-btn"
                                    onClick={handleEdit}
                                    title="Edit Employee Details"
                                    aria-label="Edit Employee Details"
                                >
                                    <FiEdit2 size={16} />
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="profile-cancel-btn"
                                    onClick={handleCancelEdit}
                                    disabled={savingDetails}
                                >
                                    Cancel
                                </button>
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
                                    <input
                                        type="text"
                                        value={editedFirstName}
                                        onChange={(event) =>
                                            setEditedFirstName(event.target.value)
                                        }
                                        placeholder="First Name"
                                        required
                                    />

                                    <input
                                        type="text"
                                        value={editedLastName}
                                        onChange={(event) =>
                                            setEditedLastName(event.target.value)
                                        }
                                        placeholder="Last Name"
                                        required
                                    />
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
                                <input
                                    type="text"
                                    value={editedMobile}
                                    onChange={(event) =>
                                        setEditedMobile(event.target.value)
                                    }
                                    placeholder="Mobile Number"
                                    maxLength="10"
                                    required
                                />
                            ) : (
                                <strong>
                                    {formatPhoneNumber(profile.mobile) || "-"}
                                </strong>
                            )}
                        </div>

                        <div className="profile-field">
                            <span>Role</span>
                            <strong>{profile.role || "-"}</strong>
                        </div>

                        <div className="profile-field">
                            <span>Joining Date</span>
                            <strong>
                                {formatDate(profile.createdOn) || "-"}
                            </strong>
                        </div>
                    </div>
                </div>

                {/* Save Employee Details */}
                {canEditProfile && (
                    <div className="profile-save-row">
                        <button
                            type="button"
                            className="profile-save-btn"
                            onClick={handleSaveChanges}
                            disabled={savingDetails || updatingProfilePhoto}
                        >
                            {savingDetails || updatingProfilePhoto
                                ? "Saving..."
                                : "Save Changes"}
                        </button>
                    </div>
                )}

                {/* Personal and Contact Accordion */}
                {!isSystemAdmin && (
                    <div className="profile-section">
                        <div className="profile-section-header profile-accordion-section-header">
                            <button
                                type="button"
                                className="accordion-header profile-accordion-toggle"
                                onClick={() => setShowPersonal((previous) => !previous)}
                                aria-expanded={showPersonal}
                            >
                                <h3>Personal & Contact</h3>
                                {showPersonal ? <FiMinus /> : <FiPlus />}
                            </button>
                            {canEditProfile && !editingPersonal && (
                                <button
                                    type="button"
                                    className="profile-edit-btn profile-accordion-edit-btn"
                                    onClick={startEditingPersonal}
                                    title="Edit Personal & Contact"
                                    aria-label="Edit Personal & Contact"
                                >
                                    <FiEdit2 size={16} />
                                </button>
                            )}
                        </div>

                        {showPersonal && (
                            <div className="accordion-body">
                                <div className="profile-field">
                                    <span>Address</span>

                                    {editingPersonal ? (
                                        <textarea
                                            value={address}
                                            onChange={(event) =>
                                                setAddress(event.target.value)
                                            }
                                            rows={2}
                                            placeholder="Enter your full address"
                                            disabled={savingPersonal}
                                        />
                                    ) : (
                                        <strong className="profile-read-value">
                                            {address || "-"}
                                        </strong>
                                    )}
                                </div>

                                <div className="profile-field">
                                    <span>Emergency Contact Name</span>

                                    {editingPersonal ? (
                                        <input
                                            type="text"
                                            value={emName}
                                            onChange={(event) =>
                                                setEmName(event.target.value)
                                            }
                                            placeholder="Full Name"
                                            disabled={savingPersonal}
                                        />
                                    ) : (
                                        <strong className="profile-read-value">
                                            {emName || "-"}
                                        </strong>
                                    )}
                                </div>

                                <div className="profile-field">
                                    <span>Emergency Contact Phone</span>

                                    {editingPersonal ? (
                                        <input
                                            type="tel"
                                            value={emPhone}
                                            onChange={(event) =>
                                                setEmPhone(event.target.value)
                                            }
                                            placeholder="10-digit mobile"
                                            maxLength={10}
                                            disabled={savingPersonal}
                                        />
                                    ) : (
                                        <strong className="profile-read-value">
                                            {emPhone || "-"}
                                        </strong>
                                    )}
                                </div>

                                {editingPersonal && (
                                    <div className="profile-save-row profile-inline-actions">
                                        <button
                                            type="button"
                                            className="profile-cancel-btn"
                                            onClick={cancelEditingPersonal}
                                            disabled={savingPersonal}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            className="profile-save-btn"
                                            onClick={handleSavePersonal}
                                            disabled={savingPersonal}
                                        >
                                            {savingPersonal
                                                ? "Saving..."
                                                : "Save Personal Info"}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Bank and Compliance Accordion */}
                {!isSystemAdmin && (
                    <div className="profile-section">
                        <div className="profile-section-header profile-accordion-section-header">
                            <button
                                type="button"
                                className="accordion-header profile-accordion-toggle"
                                onClick={() => setShowBank((previous) => !previous)}
                                aria-expanded={showBank}
                            >
                                <h3>Bank & Compliance</h3>
                                {showBank ? <FiMinus /> : <FiPlus />}
                            </button>
                            {canEditProfile && !editingSensitiveDetails && (
                                <button
                                    type="button"
                                    className="profile-edit-btn profile-accordion-edit-btn"
                                    onClick={startEditingSensitiveDetails}
                                    title="Edit Bank & Compliance"
                                    aria-label="Edit Bank & Compliance"
                                >
                                    <FiEdit2 size={16} />
                                </button>
                            )}
                        </div>

                        {showBank && (
                            <div className="accordion-body">
                                {sensitiveProfileFields.map(({ key, label }) => (
                                    <div
                                        className="profile-field"
                                        key={key}
                                    >
                                        <span>{label}</span>

                                        {editingSensitiveDetails ? (
                                            <div className="profile-sensitive-edit">
                                                <input
                                                    type="text"
                                                    value={sensitiveValues[key] || ""}
                                                    onChange={(event) =>
                                                        setSensitiveValues((current) => ({
                                                            ...current,
                                                            [key]: event.target.value
                                                        }))
                                                    }
                                                    aria-label={`New ${label}`}
                                                    disabled={savingSensitiveChange}
                                                />
                                            </div>
                                        ) : (
                                            <div className="profile-sensitive-value">
                                                <strong>{profile[key] || "-"}</strong>
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {editingSensitiveDetails ? (
                                    <div className="profile-save-row profile-inline-actions">
                                        <button
                                            type="button"
                                            className="profile-cancel-btn"
                                            onClick={cancelEditingSensitiveDetails}
                                            disabled={savingSensitiveChange}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            className="profile-save-btn"
                                            onClick={handleRequestSensitiveChanges}
                                            disabled={
                                                savingSensitiveChange ||
                                                !hasSensitiveChanges
                                            }
                                        >
                                            {savingSensitiveChange
                                                ? "Submitting..."
                                                : "Request Changes"}
                                        </button>
                                    </div>
                                ) : (
                                    <p className="profile-section-note">
                                        Changes to these fields require admin
                                        approval.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Company & Branding */}
                {!isSystemAdmin && org && (
                    <section className="profile-section company-branding-section">
                        <div className="profile-section-header profile-accordion-section-header company-branding-header">
                            <button
                                type="button"
                                className="accordion-header profile-accordion-toggle"
                                onClick={() =>
                                    setShowCompanyBranding((previous) => !previous)
                                }
                                aria-expanded={showCompanyBranding}
                            >
                                <h3>Company & Branding</h3>
                                {showCompanyBranding ? <FiMinus /> : <FiPlus />}
                            </button>
                            {isCompanyAdmin && !editingCompany && (
                                <button
                                    type="button"
                                    className="profile-edit-btn profile-accordion-edit-btn"
                                    onClick={startEditingCompany}
                                    title="Edit company name"
                                    aria-label="Edit company name"
                                >
                                    <FiEdit2 size={16} />
                                </button>
                            )}
                        </div>

                        {showCompanyBranding && (
                            <>
                        <div className="accordion-body company-branding-body">
                        <div className="company-branding-details">
                            {editingCompany ? (
                                <form
                                    className="company-form"
                                    onSubmit={handleSaveCompanyName}
                                >
                                    <div className="company-form-field">
                                        <label
                                            className="company-form-label"
                                            htmlFor="company-name-input"
                                        >
                                            Company name
                                        </label>
                                        <input
                                            id="company-name-input"
                                            type="text"
                                            className="company-form-input"
                                            value={companyName}
                                            onChange={(event) =>
                                                setCompanyName(event.target.value)
                                            }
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
                                <div className="company-branding-info">
                                    <div className="company-branding-field">
                                        <span>Company</span>
                                        <strong>{org.name || "-"}</strong>
                                    </div>
                                    <div className="company-branding-field">
                                        <span>Company code</span>
                                        <strong>{org.orgCode || "-"}</strong>
                                    </div>
                                    <div className="company-branding-field">
                                        <span>Status</span>
                                        <strong>{org.status || "-"}</strong>
                                    </div>
                                </div>
                            )}
                        </div>

                        {isCompanyAdmin && (
                            <>
                                <div className="company-branding-divider" />
                                <div className="company-branding-controls">
                                    <div className="company-branding-logo">
                                        <span className="branding-label">Company logo</span>
                                        <div className="branding-logo-row">
                                            <div className="branding-logo-chip">
                                                {(brandingLogoPreview || org.logoUrl) ? (
                                                    <img
                                                        src={brandingLogoPreview || org.logoUrl}
                                                        alt="Company logo"
                                                    />
                                                ) : (
                                                    <span className="company-branding-logo-placeholder">
                                                        {(org.name || "C").charAt(0).toUpperCase()}
                                                    </span>
                                                )}
                                            </div>
                                            <label className="branding-upload-btn">
                                                <input
                                                    type="file"
                                                    accept="image/png,image/jpeg"
                                                    onChange={handleBrandingLogoSelect}
                                                    disabled={uploadingBrandingLogo}
                                                    hidden
                                                />
                                                {uploadingBrandingLogo
                                                    ? "Uploading…"
                                                    : org.logoUrl || brandingLogoPreview
                                                        ? "Replace logo"
                                                        : "Upload logo"}
                                            </label>
                                            {(org.logoUrl || brandingLogoPreview) && (
                                                <button
                                                    type="button"
                                                    className="company-branding-remove"
                                                    onClick={handleRemoveBrandingLogo}
                                                    disabled={removingBrandingLogo}
                                                >
                                                    {removingBrandingLogo ? "Removing…" : "Remove"}
                                                </button>
                                            )}
                                            <span className="branding-hint">
                                                PNG or JPG · max 1 MB
                                            </span>
                                        </div>
                                    </div>

                                    <div className="company-branding-colour">
                                        <label className="branding-label" htmlFor="branding-color-text">
                                            Primary colour
                                        </label>
                                        <div className="branding-color-row">
                                            <input
                                                type="color"
                                                value={brandingColor}
                                                onChange={(event) => setBrandingColor(event.target.value)}
                                                className="branding-color-swatch"
                                                aria-label="Choose primary colour"
                                            />
                                            <input
                                                id="branding-color-text"
                                                type="text"
                                                value={brandingColor}
                                                onChange={(event) => setBrandingColor(event.target.value)}
                                                className="branding-color-text"
                                                maxLength={7}
                                                placeholder="#2563EB"
                                            />
                                            <span
                                                className="branding-color-preview"
                                                style={{ background: brandingColor }}
                                                aria-hidden="true"
                                            />
                                        </div>
                                        <p className="branding-hint">
                                            Used for buttons and active menu items.
                                        </p>
                                    </div>
                                </div>

                                <div className="company-branding-footer">
                                    <div className="branding-preview-navbar">
                                        {(brandingLogoPreview || org.logoUrl) && (
                                            <img
                                                src={brandingLogoPreview || org.logoUrl}
                                                alt=""
                                                className="branding-preview-logo"
                                            />
                                        )}
                                        <span className="branding-preview-name">
                                            {org.name || "Your company"}
                                        </span>
                                        <span
                                            className="branding-preview-pill"
                                            style={{ background: brandingColor }}
                                        >
                                            Preview
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        className="profile-save-btn"
                                        onClick={handleSaveBranding}
                                        disabled={savingBranding}
                                    >
                                        {savingBranding ? "Saving…" : "Save branding"}
                                    </button>
                                </div>
                            </>
                        )}
                        </div>
                            </>
                        )}
                    </section>
                )}

                {/* Uploaded Documents */}
                {!isSystemAdmin && (
                    <div className="profile-section uploaded-documents-section">
                        <h3>Uploaded Documents</h3>

                        {documents.length > 0 ? (
                            <div className="uploaded-documents-list">
                                {documents.map((document) => (
                                    <div
                                        className="uploaded-document-wrapper"
                                        key={document.type}
                                    >
                                        <div className="uploaded-document-card">
                                            <div className="document-icon">
                                                📄
                                            </div>

                                            <div className="uploaded-document-info">
                                                <span>Uploaded Document</span>

                                                <strong>
                                                    {getDocumentName(document.type)}
                                                </strong>
                                            </div>
                                        </div>

                                        <div
                                            className="document-inline-viewer"
                                            style={{ marginTop: "15px" }}
                                        >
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
