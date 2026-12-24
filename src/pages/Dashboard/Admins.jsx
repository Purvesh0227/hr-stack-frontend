import { useEffect, useState } from "react";
import { Navigate, useOutletContext } from "react-router-dom";
import AdminTable from "../../components/dashboard/AdminTable";
import InviteAdminSection from "../../components/dashboard/InviteAdminSection";
import TableFilters from "../../components/dashboard/TableFilters";
import Pagination from "../../components/Pagination";
import PageSizeSelect from "../../components/PageSizeSelect";
import useAdminList from "../../hooks/useAdminList";
import { FiFileText, FiShield } from "react-icons/fi";
import SkeletonTable from "../../components/SkeletonTable";
import ProfileChangesPanel from "../../components/ProfileChangesPanel";
import {
    getPendingProfileChangesCount,
    isRequestCancelled
} from "../../services/api";

function AdminsContent() {
    const {
        admins,
        loading,
        totalAdmins,
        totalElements,
        totalPages,
        currentPage,
        setCurrentPage,
        pageSize,
        setPageSize,
        searchTerm,
        setSearchTerm,
        fromDate,
        setFromDate,
        toDate,
        setToDate,
        hasActiveFilters,
        clearFilters,
        refresh
    } = useAdminList();

    const [showProfileChanges, setShowProfileChanges] = useState(false);
    const [pendingChanges, setPendingChanges] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        getPendingProfileChangesCount(controller.signal)
            .then(({ data }) => setPendingChanges(data?.pending || 0))
            .catch((err) => {
                if (isRequestCancelled(err)) return;
                setPendingChanges(0);
            });

        return () => controller.abort();
    }, [showProfileChanges]);

    return (
        <div className="admins-page">

            {/* Page Header */}
            <div className="admins-page-header">
                <div>
                    <p className="dashboard-eyebrow">Admin Dashboard</p>
                    <h1>Administrators</h1>
                    <p className="admins-page-subtitle">
                        Manage administrator accounts and access.
                    </p>
                </div>

                <div className="admins-header-actions">
                    <div className="admin-summary">
                        <FiShield size={18} />
                        <div>
                            <span>Administrators</span>
                            <strong>{totalAdmins}</strong>
                        </div>
                    </div>
                </div>
            </div>

            {/* Pending admin invites + Invite Admin button */}
            <InviteAdminSection />

            {/* Admin Management Card */}
            <div className="admin-card">
                <div className="admin-card-header">
                    <div>
                        <h2>Administrator Directory</h2>
                        <p>
                            {totalElements} administrator
                            {totalElements !== 1 ? "s" : ""}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="profile-changes-btn"
                        onClick={() => setShowProfileChanges(true)}
                    >
                        <FiFileText size={16} aria-hidden="true" />
                        <span>Profile Changes</span>
                        {pendingChanges > 0 && (
                            <span className="profile-changes-badge">
                                {pendingChanges > 99 ? "99+" : pendingChanges}
                            </span>
                        )}
                    </button>
                </div>

                {/* Filters */}
                <div className="admin-card-filters">
                    <TableFilters
                        searchValue={searchTerm}
                        onSearchChange={setSearchTerm}
                        searchPlaceholder="Search by ID, name or email..."
                        showDateRange
                        fromDate={fromDate}
                        toDate={toDate}
                        onFromDateChange={setFromDate}
                        onToDateChange={setToDate}
                        hasActiveFilters={hasActiveFilters}
                        onClear={clearFilters}
                    />
                </div>

                {loading && admins.length === 0 && <SkeletonTable rows={5} cols={6} />}

                {admins.length > 0 && (
                    <>
                        <AdminTable admins={admins} dimmed={loading} />
                        <div className="employee-table-footer">
                            <span>
                                Showing <strong>{admins.length}</strong> of{" "}
                                <strong>{totalElements}</strong> administrators
                            </span>
                            <div className="table-footer-controls">
                                <PageSizeSelect value={pageSize} onChange={setPageSize} />
                                <Pagination
                                    currentPage={currentPage}
                                    totalPages={totalPages}
                                    onPageChange={setCurrentPage}
                                />
                            </div>
                        </div>
                    </>
                )}

                {!loading && admins.length === 0 && (
                    <p className="no-attendance">
                        {hasActiveFilters
                            ? "No administrators match the selected filters."
                            : "No administrators available."}
                    </p>
                )}
            </div>

            {showProfileChanges && (
                <ProfileChangesPanel onClose={() => setShowProfileChanges(false)} />
            )}
        </div>
    );
}

function Admins() {
    const { role } = useOutletContext();
    if (role !== "ADMIN") {
        return <Navigate to="/" replace />;
    }
    return <AdminsContent />;
}

export default Admins;