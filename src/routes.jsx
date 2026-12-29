import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
import ProtectedRoute from "./components/ProtectedRoute";
import RoleRoute from "./components/RoleRoute";
import OrgStatusGate from "./components/OrgStatusGate";
import AlreadyLoggedIn from "./pages/AlreadyLoggedIn";
import { ROLES } from "./utils/roles";
import { readStorageJson } from "./utils/storage";

// Downloads a page only when it is opened.
// After a new deploy old files disappear, so reload once if a page fails to load.
function page(load) {
    const Component = lazy(() =>
        load()
            .then((module) => {
                sessionStorage.removeItem("chunkReload");
                return module;
            })
            .catch((error) => {
                if (navigator.onLine && !sessionStorage.getItem("chunkReload")) {
                    sessionStorage.setItem("chunkReload", "1");
                    window.location.reload();
                    return new Promise(() => {});
                }
                throw error;
            })
    );

    return function LazyPage() {
        return (
            <Suspense fallback={<p role="status" style={{ padding: 24 }}>Loading...</p>}>
                <Component />
            </Suspense>
        );
    };
}

const Register = page(() => import("./pages/Register"));
const Dashboard = page(() => import("./pages/Dashboard"));
const NotFound = page(() => import("./pages/NotFound"));
const OrgStatusPage = page(() => import("./pages/OrgStatusPage"));
const SetPassword = page(() => import("./pages/SetPassword"));
const RegisterOrg = page(() => import("./pages/RegisterOrg"));
const VerifyEmail = page(() => import("./pages/VerifyEmail"));
const ForgotPassword = page(() => import("./pages/ForgotPassword"));
const PrivacyPolicy = page(() => import("./pages/PrivacyPolicy"));
const FAQ = page(() => import("./pages/FAQ"));
const Support = page(() => import("./pages/Support"));
const QrScanPage = page(() => import("./pages/QrScanPage"));
const HomeByRole = page(() => import("./pages/Dashboard/HomeByRole"));
const Employees = page(() => import("./pages/Dashboard/Employees"));
const Admins = page(() => import("./pages/Dashboard/Admins"));
const AttendancePage = page(() => import("./pages/Dashboard/AttendancePage"));
const FinancePage = page(() => import("./pages/Dashboard/FinancePage"));
const SettingsPage = page(() => import("./pages/Dashboard/SettingsPage"));
const LeavesPage = page(() => import("./pages/Dashboard/LeavesPage"));
const HolidaysPage = page(() => import("./pages/Dashboard/HolidaysPage"));
const SupportTicketsPage = page(() => import("./pages/Dashboard/SupportTicketsPage"));
const AnnouncementsPage = page(() => import("./pages/Dashboard/AnnouncementsPage"));
const AppReleasesPage = page(() => import("./pages/Dashboard/AppReleasesPage"));
const OrganizationsPage = page(() => import("./pages/SystemAdmin/OrganizationsPage"));
const OrganizationDetailPage = page(() => import("./pages/SystemAdmin/OrganizationDetailPage"));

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