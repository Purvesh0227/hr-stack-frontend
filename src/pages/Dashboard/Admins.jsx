import { Navigate, useOutletContext } from "react-router-dom";
import AdminTable from "../../components/dashboard/AdminTable";
import InviteAdminSection from "../../components/dashboard/InviteAdminSection";
import TableFilters from "../../components/dashboard/TableFilters";
import Pagination from "../../components/Pagination";
import PageSizeSelect from "../../components/PageSizeSelect";
import useAdminList from "../../hooks/useAdminList";
import { FiShield } from "react-icons/fi";
import SkeletonTable from "../../components/SkeletonTable";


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

                <div className="admin-summary">
                    <FiShield size={18} />
                    <div>
                        <span>Administrators</span>
                        <strong>{totalAdmins}</strong>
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