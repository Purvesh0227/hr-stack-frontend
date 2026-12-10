import { useEffect, useState } from "react";
import { FaBuilding } from "react-icons/fa";
import { FiPlus, FiSearch } from "react-icons/fi";
import AddOrganizationModal from "../../components/systemAdmin/AddOrganizationModal";
import Pagination from "../../components/Pagination";
import PageSizeSelect from "../../components/PageSizeSelect";
import SkeletonTable from "../../components/SkeletonTable";
import useDebounce from "../../hooks/useDebounce";
import { useNotification } from "../../contexts/NotificationContext";
import { getOrganizations, isRequestCancelled } from "../../services/api";
import { getErrorMessage } from "../../utils/errorUtils";
import { formatDate } from "../../utils/dateUtils";
import "../../styles/systemAdmin.css";
import { useNavigate } from "react-router-dom";

const DEFAULT_PAGE_SIZE = 10;

const STATUS_OPTIONS = [
    { value: "", label: "All statuses" },
    { value: "ACTIVE", label: "Active" },
    { value: "PENDING_APPROVAL", label: "Pending approval" },
    { value: "SUSPENDED", label: "Suspended" },
    { value: "REJECTED", label: "Rejected" }
];

const STATUS_LABEL = {
    ACTIVE: "Active",
    PENDING_APPROVAL: "Pending approval",
    SUSPENDED: "Suspended",
    REJECTED: "Rejected"
};

const DOCS_LABEL = {
    NONE: "No documents",
    INCOMPLETE: "Incomplete",
    PENDING: "Pending review",
    REJECTED: "Rejected",
    VERIFIED: "Verified"
};

function OrganizationsPage() {
    const { showNotification } = useNotification();

    const [orgs, setOrgs] = useState([]);
    const [loading, setLoading] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    const [showAddModal, setShowAddModal] = useState(false);

    const navigate = useNavigate();

    const debouncedSearch = useDebounce(searchTerm.trim(), 400);

    // Any filter or page-size change goes back to page 1 (same rule as useAdminList)
    const filterKey = [debouncedSearch, statusFilter, pageSize].join("|");
    const [lastFilterKey, setLastFilterKey] = useState(filterKey);

    if (lastFilterKey !== filterKey) {
        setLastFilterKey(filterKey);
        setCurrentPage(1);
    }

    const hasActiveFilters = Boolean(searchTerm.trim() || statusFilter);

    const clearFilters = () => {
        setSearchTerm("");
        setStatusFilter("");
    };

    useEffect(() => {
        const controller = new AbortController();

        const loadOrganizations = async () => {
            try {
                setLoading(true);

                const { data } = await getOrganizations({
                    search: debouncedSearch,
                    status: statusFilter,
                    page: currentPage - 1,
                    size: pageSize,
                    signal: controller.signal
                });

                // Current page no longer exists
                if (data.totalPages > 0 && currentPage > data.totalPages) {
                    setCurrentPage(data.totalPages);
                    return;
                }

                setOrgs(data.content);
                setTotalElements(data.totalElements);
                setTotalPages(data.totalPages);
            } catch (error) {
                if (isRequestCancelled(error)) {
                    return;
                }
                showNotification(
                    getErrorMessage(error, "Unable to fetch companies"),
                    "error"
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadOrganizations();

        // Cancels the stale request on every change / unmount
        return () => controller.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch, statusFilter, pageSize, currentPage, refreshKey]);

    const handleCreated = () => {
        setShowAddModal(false);
        showNotification("Company added. The owner has been emailed a link.", "success");
        setCurrentPage(1);
        setRefreshKey((key) => key + 1);
    };

    return (
        <>
            <div className="admins-page">

                {/* Page header */}
                <div className="admins-page-header">
                    <div>
                        <p className="dashboard-eyebrow">System Admin</p>
                        <h1>Companies</h1>
                        <p className="admins-page-subtitle">
                            Review, approve and manage company accounts.
                        </p>
                    </div>

                    {/* Company count */}
                    <div className="admin-summary">
                        <FaBuilding size={18} />
                        <div>
                            <span>Companies</span>
                            <strong>{totalElements}</strong>
                        </div>
                    </div>
                </div>

                {/* Card */}
                <div className="admin-card">

                    <div className="admin-card-header">
                        <div>
                            <h2>Company Directory</h2>
                            <p>
                                {totalElements} compan{totalElements === 1 ? "y" : "ies"}
                            </p>
                        </div>

                        <div className="admin-card-actions">
                            <button
                                className="primary-btn"
                                onClick={() => setShowAddModal(true)}
                            >
                                <FiPlus size={16} />
                                Add Company
                            </button>
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="admin-card-filters sa-toolbar">
                        <div className="sa-search">
                            <FiSearch size={16} />
                            <input
                                type="search"
                                placeholder="Search by name or code..."
                                aria-label="Search companies"
                                value={searchTerm}
                                onChange={(event) => setSearchTerm(event.target.value)}
                            />
                        </div>

                        <select
                            aria-label="Filter by status"
                            value={statusFilter}
                            onChange={(event) => setStatusFilter(event.target.value)}
                        >
                            {STATUS_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>

                        {hasActiveFilters && (
                            <button type="button" className="sa-btn" onClick={clearFilters}>
                                Clear
                            </button>
                        )}
                    </div>

                    {loading && orgs.length === 0 && (
                        <SkeletonTable rows={5} cols={6} />
                    )}

                    {/* Table */}
                    {orgs.length > 0 && (
                        <>
                            <div
                                className="employee-table-wrapper"
                                style={{ opacity: loading ? 0.6 : 1, transition: "opacity .15s" }}
                            >
                                <table className="employee-table">
                                    <thead>
                                        <tr>
                                            <th>Company</th>
                                            <th>Code</th>
                                            <th>Status</th>
                                            <th>Documents</th>
                                            <th>Admins</th>
                                            <th>Added</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {orgs.map((org) => (
                                            <tr
                                                key={org.id}
                                                className="sa-row-link"
                                                onClick={() => navigate(`/organizations/${org.id}`)}
                                            >
                                                <td>{org.name}</td>
                                                <td><code>{org.orgCode}</code></td>
                                                <td>
                                                    <span className={`sa-pill sa-pill-${org.status.toLowerCase()}`}>
                                                        {STATUS_LABEL[org.status] || org.status}
                                                    </span>
                                                </td>
                                                <td>{DOCS_LABEL[org.docsStatus] || org.docsStatus}</td>
                                                <td>{org.adminCount}</td>
                                                <td>{formatDate(org.createdOn)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="employee-table-footer">
                                <span>
                                    Showing <strong>{orgs.length}</strong> of{" "}
                                    <strong>{totalElements}</strong> companies
                                </span>

                                <div className="table-footer-controls">
                                    <PageSizeSelect
                                        value={pageSize}
                                        onChange={setPageSize}
                                    />

                                    <Pagination
                                        currentPage={currentPage}
                                        totalPages={totalPages}
                                        onPageChange={setCurrentPage}
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    {/* Empty state */}
                    {!loading && orgs.length === 0 && (
                        <p className="no-attendance">
                            {hasActiveFilters
                                ? "No companies match the selected filters."
                                : "No companies yet. Click Add Company to create one."}
                        </p>
                    )}
                </div>
            </div>

            {showAddModal && (
                <AddOrganizationModal
                    onClose={() => setShowAddModal(false)}
                    onCreated={handleCreated}
                />
            )}
        </>
    );
}

export default OrganizationsPage;