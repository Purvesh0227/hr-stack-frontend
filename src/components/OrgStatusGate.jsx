import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getMyOrganization } from "../services/api";
import { readStorageItem } from "../utils/storage";
import { ORG_STATUS, ROLES } from "../utils/roles";

function OrgStatusGate({ children }) {
    const location = useLocation();
    const role = readStorageItem("role");
    const needsCheck = role !== ROLES.SYSTEM_ADMIN;

    const [status, setStatus] = useState(null); // null = not checked yet

    useEffect(() => {
        if (!needsCheck) return undefined;

        let cancelled = false;

        getMyOrganization()
            .then((res) => {
                if (cancelled) return;
                const { name, status: freshStatus } = res.data;
                localStorage.setItem("orgName", name ?? "");
                localStorage.setItem("orgStatus", freshStatus ?? "");
                setStatus(freshStatus);
            })
            .catch((error) => {
                if (cancelled) return;
                // Could not check (e.g. network). Do not lock the user out of the
                // screen; the backend still blocks every real request.
                console.warn("Could not check company status", error?.message);
                setStatus((previous) => previous ?? ORG_STATUS.ACTIVE);
            });

        return () => {
            cancelled = true;
        };
    }, [location.pathname, needsCheck]);

    if (!needsCheck) return children;

    if (status === null) {
        return <div className="org-gate-loading">Loading...</div>;
    }

    if (status !== ORG_STATUS.ACTIVE) {
        return <Navigate to="/org-status" replace />;
    }

    return children;
}

export default OrgStatusGate;