import { Navigate } from "react-router-dom";
import { readStorageItem } from "../utils/storage";
import { ROLES, getHomePathForRole } from "../utils/roles";


function RoleRoute({ allowedRoles, children }) {
    const role = readStorageItem("role");

    if (allowedRoles.includes(role)) {
        return children;
    }

    if (!Object.values(ROLES).includes(role)) {
        return <Navigate to="/login" replace />;
    }

    return <Navigate to={getHomePathForRole(role)} replace />;
}

export default RoleRoute;