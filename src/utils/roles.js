// Role and company-status names. Must match the backend exactly.
export const ROLES = {
    SYSTEM_ADMIN: "SYSTEM_ADMIN",
    ADMIN: "ADMIN",
    EMPLOYEE: "EMPLOYEE"
};

export const ORG_STATUS = {
    PENDING_APPROVAL: "PENDING_APPROVAL",
    ACTIVE: "ACTIVE",
    SUSPENDED: "SUSPENDED",
    REJECTED: "REJECTED"
};

// Every role uses the same shell at "/". Pages inside are picked by role.
export const getHomePathForRole = () => "/";