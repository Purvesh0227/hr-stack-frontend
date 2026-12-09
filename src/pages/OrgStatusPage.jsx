import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMyOrganization } from "../services/api";
import { clearStorage, readStorageItem } from "../utils/storage";
import { ORG_STATUS } from "../utils/roles";
import "../styles/orgStatus.css";

const COPY = {
    [ORG_STATUS.PENDING_APPROVAL]: {
        title: "Awaiting approval",
        message:
            "Your company registration is being reviewed. You can use HRStack as soon as it is approved."
    },
    [ORG_STATUS.REJECTED]: {
        title: "Registration rejected",
        message: "Your company registration was not approved."
    },
    [ORG_STATUS.SUSPENDED]: {
        title: "Account suspended",
        message:
            "Your company account is suspended. Please contact support for help."
    }
};

// The only page a pending, rejected or suspended company can see.
function OrgStatusPage() {
    const navigate = useNavigate();

    const [org, setOrg] = useState({
        name: readStorageItem("orgName") || "",
        status: readStorageItem("orgStatus") || ""
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const check = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const { data } = await getMyOrganization();
            localStorage.setItem("orgName", data.name ?? "");
            localStorage.setItem("orgStatus", data.status ?? "");

            if (data.status === ORG_STATUS.ACTIVE) {
                navigate("/", { replace: true });
                return;
            }
            setOrg(data);
        } catch {
            setError("Could not check the status. Please try again.");
        } finally {
            setLoading(false);
        }
    }, [navigate]);

    useEffect(() => {
        check();
    }, [check]);

    const logout = () => {
        clearStorage();
        navigate("/login", { replace: true });
    };

    const copy = COPY[org.status] || {
        title: "Account not available",
        message: "Your company account cannot be used right now."
    };

    const reason =
        org.status === ORG_STATUS.REJECTED
            ? org.rejectionReason
            : org.status === ORG_STATUS.SUSPENDED
              ? org.suspendReason
              : "";

    return (
        <div className="org-status-page">
            <div className="org-status-card">
                <h1>{copy.title}</h1>
                {org.name && <p className="org-status-org">{org.name}</p>}
                <p className="org-status-message">{copy.message}</p>

                {/* React escapes this text, so it is safe to show as is */}
                {reason && (
                    <p className="org-status-reason">
                        <strong>Reason: </strong>
                        {reason}
                    </p>
                )}

                {error && <p role="alert">{error}</p>}

                <div className="org-status-actions">
                    <button type="button" onClick={check} disabled={loading}>
                        {loading ? "Checking..." : "Check again"}
                    </button>
                    <button type="button" onClick={logout}>
                        Log out
                    </button>
                </div>
            </div>
        </div>
    );
}

export default OrgStatusPage;