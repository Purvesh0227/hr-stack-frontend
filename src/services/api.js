import axios from "axios";

const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

const API = axios.create({
    baseURL: `${API_BASE_URL}/employee`
});

// Automatically attach JWT to every request
API.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Separate API for file endpoints
const FILE_API = axios.create({
    baseURL: API_BASE_URL
});

// Automatically attach JWT to file requests
FILE_API.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// If token expired/invalid, clear login data and go to login page
const handleUnauthorized = (error) => {
    if (error.response?.status === 401) {
        ["token", "employee", "email", "role", "orgName", "orgStatus"].forEach((key) =>
            localStorage.removeItem(key)
        );

        const loginPath = `${import.meta.env.BASE_URL}login`;

        if (!window.location.pathname.endsWith("/login")) {
            window.location.replace(loginPath);
        }
    }

    // Company was suspended while the user was working
    if (
        error.response?.status === 403 &&
        error.response?.data?.code === "ORG_NOT_ACTIVE" &&
        !window.location.pathname.endsWith("/org-status")
    ) {
        window.location.replace(`${import.meta.env.BASE_URL}org-status`);
    }
    return Promise.reject(error);
};

API.interceptors.response.use((response) => response, handleUnauthorized);
FILE_API.interceptors.response.use((response) => response, handleUnauthorized);


// Lets callers detect aborted requests without importing axios
export const isRequestCancelled = axios.isCancel;

// Login
export const loginEmployee = (loginData) => API.post("/login", loginData);

// Register Employee
export const registerEmployee = (employeeData) => API.post("/register", employeeData,
    {
        headers: {
            "Content-Type": "multipart/form-data"
        }
    }
);

// Create Admin
// export const createAdmin = (adminData) =>  API.post("/createAdmin", adminData);

// Get All Admins
// Get All Admins (server-side search + joining date range + pagination)
export const getAllAdmins = ({
    search = "",
    from,
    to,
    page = 0,
    size = 10,
    signal
} = {}) =>
    API.get("/allAdmins", {
        params: { search, from, to, page, size },
        signal
    });

// Get Admin Profile
export const getAdminProfile = (email) =>
    API.get("/adminProfile", { params: { email } });

// Admin dashboard analytics
export const getAnalytics = ({ signal } = {}) =>
    API.get("/analytics", { signal });



export const getAllEmployees = ({
    search = "",
    status = "",
    from,
    to,
    page = 0,
    size = 10,
    signal
} = {}) =>
    API.get("/allEmployees", {
        params: {
            search,
            status: status || undefined,   
            from,
            to,
            page,
            size
        },
        signal
    });

// Get Employee by UUID
export const getEmployeeById = (uuid) =>
    API.get(`/${uuid}`);

// Update Employee
// Update Employee Details
export const updateEmployee = (uuid, employeeData) =>
    API.put(`/${uuid}`, employeeData);


// Update Employee Profile Photo
// Uses the same PUT /employee/{uuid} endpoint
export const updateEmployeeProfilePhoto = (
    uuid,
    profilePhoto
) => {

    const formData = new FormData();

    formData.append(
        "profilePhoto",
        profilePhoto
    );

    return API.put(
        `/${uuid}`,
        formData,
        {
            headers: {
                "Content-Type": "multipart/form-data"
            }
        }
    );
};

// Mark attendance
export const markAttendance = (otp) =>
    API.post("/attendance", { otp });

// Get attendance (server-side search + date range + pagination)
// scope: "MY" or "ALL". from/to: epoch millis (optional). page is 0-based.
// Undefined params are omitted from the query string by axios.
export const searchAttendance = ({
    scope = "MY",
    search = "",
    from,
    to,
    page = 0,
    size = 7,
    signal
} = {}) =>
    API.get("/attendance/view", {
        params: {
            scope,
            search,
            from,
            to,
            page,
            size
        },
        signal
    });

// Create OTP
// Create OTP
export const createOtp = (date, department) =>
    API.post("/createotp", {
        date,
        department
    });

// ---------------- Holidays ----------------

export const getHolidays = ({
    fromDate,
    toDate,
    search = "",
    page = 0,
    size = 10,
    signal
} = {}) =>
    API.get("/holidays", {
        params: { fromDate, toDate, search, page, size },
        signal
    });

export const getUpcomingHolidays = (limit = 5, signal) =>
    API.get("/holidays/upcoming", { params: { limit }, signal });

export const createHoliday = (data) =>
    API.post("/holidays", data);

export const updateHoliday = (id, data) =>
    API.put(`/holidays/${id}`, data);

export const deleteHoliday = (id) =>
    API.delete(`/holidays/${id}`);


// ---------------- Attendance Corrections ----------------

export const getCorrectionUploadUrl = (fileName, contentType) =>
    API.get("/attendance/corrections/upload-url", { params: { fileName, contentType } });

export const createCorrectionRequest = (data) =>
    API.post("/attendance/corrections", data);

export const getMyCorrectionRequests = (signal) =>
    API.get("/attendance/corrections/mine", { signal });

export const getCorrectionRequests = ({ status = "PENDING", search = "", page = 0, size = 10, signal } = {}) =>
    API.get("/attendance/corrections", { params: { status, search, page, size }, signal });

export const getCorrectionPendingCount = (signal) =>
    API.get("/attendance/corrections/pending-count", { signal });

export const approveCorrectionRequest = (id, adminNote) =>
    API.post(`/attendance/corrections/${id}/approve`, { adminNote });

export const rejectCorrectionRequest = (id, adminNote) =>
    API.post(`/attendance/corrections/${id}/reject`, { adminNote });

export const uploadCorrectionProof = (uploadUrl, file) =>
    axios.put(uploadUrl, file, { headers: { "Content-Type": file.type } });

// ---------------- Salary / Finance ----------------

// Create or update salary structure (Admin)
export const createOrUpdateSalaryStructure = (structureData) =>
    API.post("/salary/structure", structureData);

// Get salary structure for an employee (Admin)
export const getSalaryStructure = (empId) =>
    API.get(`/salary/structure/${empId}`);

// Generate salary slip for an employee/month/year (Admin)
export const generateSalary = (empId, month, year) =>
    API.post("/salary/generate", null, {
        params: { empId, month, year }
    });

// View salary slips - scope: "MY" or "ALL"
// View salary slips (server-side search + month/year + pagination)
// scope: "MY" or "ALL". month 1-12 and year are optional.
export const viewSalarySlips = ({
    scope = "MY",
    search = "",
    month,
    year,
    page = 0,
    size = 10,
    signal
} = {}) =>
    API.get("/salary/view", {
        params: { scope, search, month, year, page, size },
        signal
    });

// Download salary slip PDF
export const downloadSalarySlip = (empId, month, year) =>
    API.get("/salary/download", {
        params: { empId, month, year },
        responseType: "blob"
    });

// Upload salary slip to temporary MinIO bucket
export const getTempUploadUrl = (empId, month, year) =>
    FILE_API.post("/files/temp/upload-url", null, {
        params: {
            empId,
            month,
            year
        }
    });
// Replace existing salary slip
export const replaceSalarySlip = (
    empId,
    month,
    year,
    tempObjectKey
) =>
    API.post("/salary/replace", null, {
        params: {
            empId,
            month,
            year,
            tempObjectKey
        }
    });

    export const uploadFileDirectlyToMinio = (uploadUrl, file) =>
    axios.put(uploadUrl, file, {
        headers: {
            "Content-Type": file.type
        }
    });

export const getEmployeeDocumentUploadUrl = (uuid, documentType) =>
    API.get(`/${uuid}/documents/upload-url`, {
        params: { documentType }
    });

export const uploadDocumentDirectlyToMinio = (uploadUrl, file) =>
    axios.put(uploadUrl, file, {
        headers: {
            "Content-Type": file.type
        }
    });

    export const saveEmployeeDocuments = (uuid, data) =>
    API.post(`/${uuid}/documents`, data);

    export const activateEmployee = (uuid) =>
    API.patch(`/${uuid}/activate`);

    export const requestEmployeeDocuments = (uuid) =>
        API.patch(`/${uuid}/request-documents`);

    export const getEmployeeDocumentViewUrl = (
    uuid,
    documentType) =>
    API.get(`/${uuid}/documents/view-url`, { params: { documentType }});

    // forgot password 

    export const forgotPassword = (data) => API.post("/forgot-password", data);
    export const verifyResetOtp = (data) => API.post("/verify-reset-otp", data);
    export const resetPassword = (data) => API.post("/reset-password",data);


    export const sendEmailVerificationOtp = (data) => API.post("/email-verification/send", data);
    export const verifyEmailOtp = (data) => API.post("/email-verification/verify", data);

    export const sendEmailVerificationLink = (data) => API.post("/email-verification/send-link", data);

    export const confirmEmailVerificationLink = (token) =>
    API.post("/email-verification/confirm-link", null, {
        params: { token }
    });

    export const getEmailVerificationStatus = (data) =>
    API.post("/email-verification/status", data);

    // login otp 
    export const verifyLoginOtp = (data) => API.post("/login/verify-otp", data);
    export const resendLoginOtp = (data) => API.post("/login/resend-otp", data);

    // Google sign-in
    export const googleLogin = (idToken) => API.post("/google-login", { idToken });

    //google sign-up 
    // export const googleSignupStart = (idToken) => API.post("/google-signup/start", { idToken });
    // export const googleSignupComplete = (data) => API.post("/google-signup/complete", data);

    // ---------------- QR Attendance ----------------

// Admin: create 5-minute QR session (token is returned only once)
export const createQrSession = (department) =>
    API.post("/attendance/qr/sessions", { department });

// Admin: live status + scan count
export const getQrSessionStatus = (sessionId, signal) =>
    API.get(`/attendance/qr/sessions/${sessionId}`, { signal });

// Admin: revoke QR early
export const revokeQrSession = (sessionId) =>
    API.delete(`/attendance/qr/sessions/${sessionId}`);

// Admin: email QR + link to all active employees (once per QR)
export const emailQrSession = (sessionId, token) =>
    API.post(`/attendance/qr/sessions/${sessionId}/email`, { token });

// Admin + Employee: submit scanned token
export const markQrAttendance = (token) =>
    API.post("/attendance/qr/mark", { token });

// ---------------- App Releases ----------------

export const getAdminAppReleases = (platform) =>
    API.get("/app-releases/admin", { params: { platform } });

export const getPublicAppReleases = (platform) =>
    API.get("/app-releases/public", { params: { platform } });

export const createAppRelease = (data) =>
    API.post("/app-releases", data);

export const updateAppRelease = (id, data) =>
    API.put(`/app-releases/${id}`, data);

export const deleteAppRelease = (id) =>
    API.delete(`/app-releases/${id}`);

// ---------------- Support Tickets ----------------

export const createSupportTicket = (data) =>
    API.post("/support", data);

export const getAdminSupportTickets = (status = "ALL", page = 0, size = 10) =>
    API.get("/support/admin", { params: { status, page, size } });

export const updateSupportTicketStatus = (ticketId, status) =>
    API.patch(`/support/admin/${ticketId}/status`, { status });

export const getMySupportTickets = (page = 0, size = 5) =>
    API.get("/support/my-tickets", { params: { page, size } });

export const getSupportTicketUploadUrl = (fileName, contentType) =>
    API.get("/support/upload-url", { params: { fileName, contentType } });

export const getSupportAttachmentViewUrl = (ticketId, attachmentId) =>
    API.get(`/support/admin/${ticketId}/attachments/${attachmentId}/view-url`);

// Company of the logged-in user (status page, sidebar name)
export const getMyOrganization = () => FILE_API.get("/organization/me");


// Calls that must work while logged out (invitation links)
const PUBLIC_API = axios.create({ baseURL: API_BASE_URL });

// System admin: companies
export const getOrganizationStats = ({ signal } = {}) =>
    FILE_API.get("/organization/stats", { signal });

export const getOrganizations = ({ search = "", status = "", page = 0, size = 10, signal } = {}) =>
    FILE_API.get("/organization", { params: { search, status, page, size }, signal });

export const createOrganization = (data) => FILE_API.post("/organization", data);

// Invitation (public)
export const validateInvitation = (token) =>
    PUBLIC_API.get("/invitation/validate", { params: { token } });

export const acceptInvitation = (data) =>
    PUBLIC_API.post("/invitation/accept", data);

export const registerOrganization = (formData) =>
    PUBLIC_API.post("/public/organization/register", formData, {
        headers: { "Content-Type": "multipart/form-data" }
    });

export const renameMyOrganization = (name) =>
    FILE_API.patch("/organization/me", { name });

// System admin: company details and actions 
export const getOrganizationDetail = (id) =>
    FILE_API.get(`/organization/${id}`);

export const getOrganizationAuditLog = (id) =>
    FILE_API.get(`/organization/${id}/audit-log`);

export const uploadOrganizationDocument = (id, formData) =>
    FILE_API.post(`/organization/${id}/documents`, formData, {
        headers: { "Content-Type": undefined }
    });

export const getOrganizationDocumentViewUrl = (id, docType) =>
    FILE_API.get(`/organization/${id}/documents/${docType}/view-url`);

export const verifyOrganizationDocument = (id, docType) =>
    FILE_API.patch(`/organization/${id}/documents/${docType}/verify`);

export const rejectOrganizationDocument = (id, docType, reason) =>
    FILE_API.patch(`/organization/${id}/documents/${docType}/reject`, { reason });

export const approveOrganization = (id) =>
    FILE_API.patch(`/organization/${id}/approve`);

export const rejectOrganization = (id, reason) =>
    FILE_API.patch(`/organization/${id}/reject`, { reason });

export const suspendOrganization = (id, reason) =>
    FILE_API.patch(`/organization/${id}/suspend`, { reason });

export const activateOrganization = (id) =>
    FILE_API.patch(`/organization/${id}/activate`);

export const regenerateOrganizationCode = (id) =>
    FILE_API.patch(`/organization/${id}/regenerate-code`);

export const inviteOrganizationAdmin = (id, data) =>
    FILE_API.post(`/organization/${id}/admins/invite`, data);

export const createEmployeeInvite = (data) => API.post("/invitation", data);
export const getPendingEmployeeInvites = () => API.get("/invitation/pending");
export const resendEmployeeInvite = (id) => API.post(`/invitation/${id}/resend`);
export const cancelEmployeeInvite = (id) => API.delete(`/invitation/${id}`);

export const createAdminInvite = (data) => API.post("/invitation/admin", data);
export const getPendingAdminInvites = () => API.get("/invitation/admin/pending");
export const resendAdminInvite = (id) => API.post(`/invitation/admin/${id}/resend`);
export const cancelAdminInvite = (id) => API.delete(`/invitation/admin/${id}`);
// ---------------- Chatbot ----------------
export const askChatbot = (question, history = [], currentPage = "", supportIntent = false) =>
    API.post("/chatbot/ask", { question, history, currentPage, supportIntent });

export const getChatbotCredits = () =>
    API.get("/chatbot/credits");


// ----------profile changes request-------------
export const updatePersonalProfile = (data) => API.put("/profile/personal", data);
export const requestSensitiveChange = (data) => API.post("/profile/change-request", data);
export const getPendingProfileChanges = ({ status = "PENDING", search = "", page = 0, size = 10 } = {}) =>
    API.get("/profile/change-requests", { params: { status, search, page, size } });
export const getPendingProfileChangesCount = () => API.get("/profile/change-requests/pending-count");
export const approveProfileChange = (id, adminNote = "") => API.post(`/profile/change-requests/${id}/approve`, { adminNote });
export const rejectProfileChange = (id, adminNote = "") => API.post(`/profile/change-requests/${id}/reject`, { adminNote });

export const getGroupedProfileChanges = ({ status = "PENDING", signal } = {}) =>
    API.get("/profile/change-requests/grouped", { params: { status }, signal });

export const approveAllProfileChanges = (empId, adminNote = "") =>
    API.post(`/profile/change-requests/emp/${empId}/approve`, { adminNote });

export const rejectAllProfileChanges = (empId, adminNote = "") =>
    API.post(`/profile/change-requests/emp/${empId}/reject`, { adminNote });

// ---------------- Leaves ----------------

export const getMyLeaveBalances = (signal) =>
    API.get("/leaves/balances", { signal });

export const getMyLeaves = (signal) =>
    API.get("/leaves/mine", { signal });

export const applyLeave = (data) =>
    API.post("/leaves", data);

export const getLeaveRequests = ({ status = "PENDING", page = 0, size = 10, signal } = {}) =>
    API.get("/leaves", { params: { status, page, size }, signal });

export const approveLeave = (id, adminNote = "") =>
    API.post(`/leaves/${id}/approve`, { adminNote });

export const rejectLeave = (id, adminNote = "") =>
    API.post(`/leaves/${id}/reject`, { adminNote });

export const getLeaveCalendar = (year, month, signal) =>
    API.get("/leaves/calendar", { params: { year, month }, signal });

// ---------------- Bulk Operations ----------------

export const downloadEmployeeInviteTemplate = () =>
    API.get("/bulk/invite/template", { responseType: "blob" });

export const downloadAdminInviteTemplate = () =>
    API.get("/bulk/invite/admin/template", { responseType: "blob" });

export const validateBulkInvite = (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return API.post("/bulk/invite/validate", fd, {
        headers: { "Content-Type": "multipart/form-data" }
    });
};

export const importBulkInvite = (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return API.post("/bulk/invite/import", fd, {
        headers: { "Content-Type": "multipart/form-data" }
    });
};

export const validateBulkAdminInvite = (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return API.post("/bulk/invite/admin/validate", fd, {
        headers: { "Content-Type": "multipart/form-data" }
    });
};

export const importBulkAdminInvite = (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return API.post("/bulk/invite/admin/import", fd, {
        headers: { "Content-Type": "multipart/form-data" }
    });
};

export const bulkGenerateSalary = (month, year) =>
    API.post("/bulk/salary/generate", null, { params: { month, year } });

// ---------------- Payroll Reports ----------------

export const getPayrollReport = (month, year, signal) =>
    API.get("/salary/reports", { params: { month, year }, signal });

export const downloadPayrollDisbursementCsv = (month, year) =>
    API.get("/salary/reports/csv/disbursement", {
        params: { month, year },
        responseType: "blob"
    });

export const downloadPayrollDeductionsCsv = (month, year) =>
    API.get("/salary/reports/csv/deductions", {
        params: { month, year },
        responseType: "blob"
    });

// ---------------- Branding ---------------

export const getBrandingUploadUrl = (fileName, contentType) =>
    FILE_API.get("/organization/me/branding/upload-url", { params: { fileName, contentType } });

export const uploadBrandingLogo = (uploadUrl, file) =>
    axios.put(uploadUrl, file, { headers: { "Content-Type": file.type } });

export const saveBranding = (primaryColor) =>
    FILE_API.patch("/organization/me/branding", { primaryColor });

export const removeBrandingLogo = () =>
    FILE_API.delete("/organization/me/branding/logo");

export default API;

