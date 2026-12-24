import { Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";
import RoleRoute from "./components/RoleRoute";
import OrgStatusGate from "./components/OrgStatusGate";
import OrgStatusPage from "./pages/OrgStatusPage";
import SetPassword from "./pages/SetPassword";
import { ROLES } from "./utils/roles";
import RegisterOrg from "./pages/RegisterOrg";
import LeavesPage from "./pages/Dashboard/LeavesPage";

import OrganizationDetailPage from "./pages/SystemAdmin/OrganizationDetailPage";

import SupportTicketsPage from "./pages/Dashboard/SupportTicketsPage";

import PrivacyPolicy from "./pages/PrivacyPolicy";
import FAQ from "./pages/FAQ";

import VerifyEmail from "./pages/VerifyEmail";
import AppReleasesPage from "./pages/Dashboard/AppReleasesPage";
import Support from "./pages/Support";
import QrScanPage from "./pages/QrScanPage";

import HomeByRole from "./pages/Dashboard/HomeByRole";
import Employees from "./pages/Dashboard/Employees";
import Admins from "./pages/Dashboard/Admins";
import AttendancePage from "./pages/Dashboard/AttendancePage";
import FinancePage from "./pages/Dashboard/FinancePage";
import SettingsPage from "./pages/Dashboard/SettingsPage";
import AlreadyLoggedIn from "./pages/AlreadyLoggedIn";
import ForgotPassword from "./pages/ForgotPassword";
import { readStorageJson } from "./utils/storage";
import AnnouncementsPage from "./pages/Dashboard/AnnouncementsPage";
import OrganizationsPage from "./pages/SystemAdmin/OrganizationsPage";


import HolidaysPage from "./pages/Dashboard/HolidaysPage";

function AuthEntry({ children }) {
    const employee = readStorageJson("employee");

    if (employee) {
        return <AlreadyLoggedIn />;
    }

    return children;
}

const ALL_ROLES = [ROLES.ADMIN, ROLES.EMPLOYEE, ROLES.SYSTEM_ADMIN];
const COMPANY_ROLES = [ROLES.ADMIN, ROLES.EMPLOYEE];

function AppRoutes() {
    return (
        <Routes>
            <Route path="/login" element={<AuthEntry> <Login /> </AuthEntry>} />
            <Route path="/register" element={<AuthEntry> <Register /> </AuthEntry>} />
            <Route path="/register-org" element={<RegisterOrg />} />
            <Route path="/set-password" element={<SetPassword />} />

            <Route path="/verify-email" element={<VerifyEmail />} />

            <Route path="/forgot-password" element={<AuthEntry><ForgotPassword /></AuthEntry>} />

            <Route path="/org-status" element={
                <ProtectedRoute>
                    <RoleRoute allowedRoles={COMPANY_ROLES}>
                        <OrgStatusPage />
                    </RoleRoute>
                </ProtectedRoute>
            } />

            {/* One shell for every logged-in role. Pages inside are picked by role. */}
            <Route
                path="/"
                element={
                    <ProtectedRoute>
                        <RoleRoute allowedRoles={ALL_ROLES}>
                            <OrgStatusGate>
                                <Dashboard />
                            </OrgStatusGate>
                        </RoleRoute>
                    </ProtectedRoute>
                }
            >
                <Route index element={<HomeByRole />} />

                {/* System admin only */}
                <Route path="organizations" element={
                    <RoleRoute allowedRoles={[ROLES.SYSTEM_ADMIN]}><OrganizationsPage /></RoleRoute>
                } />

                <Route path="organizations/:id" element={
                    <RoleRoute allowedRoles={[ROLES.SYSTEM_ADMIN]}><OrganizationDetailPage /></RoleRoute>
                } />

                {/* Company admin only */}
                <Route path="employees" element={
                    <RoleRoute allowedRoles={[ROLES.ADMIN]}><Employees /></RoleRoute>
                } />
                <Route path="admins" element={
                    <RoleRoute allowedRoles={[ROLES.ADMIN]}><Admins /></RoleRoute>
                } />
                <Route path="support-tickets" element={
                    <RoleRoute allowedRoles={[ROLES.ADMIN]}><SupportTicketsPage /></RoleRoute>
                } />

                <Route path="holidays" element={
                    <RoleRoute allowedRoles={[ROLES.ADMIN]}><HolidaysPage /></RoleRoute>
                } />

                {/* Company admin and employee */}
                <Route path="attendance" element={
                    <RoleRoute allowedRoles={COMPANY_ROLES}><AttendancePage /></RoleRoute>
                } />

                <Route path="leaves" element={
                    <RoleRoute allowedRoles={COMPANY_ROLES}><LeavesPage /></RoleRoute>
                } />
                
                <Route path="announcements" element={
                    <RoleRoute allowedRoles={COMPANY_ROLES}><AnnouncementsPage /></RoleRoute>
                } />
                <Route path="app-releases" element={
                    <RoleRoute allowedRoles={COMPANY_ROLES}><AppReleasesPage /></RoleRoute>
                } />
                <Route path="finance" element={
                    <RoleRoute allowedRoles={COMPANY_ROLES}><FinancePage /></RoleRoute>
                } />

                <Route path="settings" element={<SettingsPage />} />
            </Route>

            <Route
                path="/attendance/scan"
                element={
                    <ProtectedRoute>
                        <RoleRoute allowedRoles={COMPANY_ROLES}>
                            <OrgStatusGate>
                                <QrScanPage />
                            </OrgStatusGate>
                        </RoleRoute>
                    </ProtectedRoute>
                }
            />

            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/help" element={<FAQ />} />
            <Route path="/support" element={<Support />} />

            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}

export default AppRoutes;