import { useEffect, useState } from "react";
import { Navigate, useOutletContext } from "react-router-dom";
import {
    getHolidays,
    createHoliday,
    updateHoliday,
    deleteHoliday,
    isRequestCancelled
} from "../../services/api";
import { useNotification } from "../../contexts/NotificationContext";
import Pagination from "../../components/Pagination";
import PageSizeSelect from "../../components/PageSizeSelect";
import SkeletonTable from "../../components/SkeletonTable";
import "../../styles/Holidays.css";

const DEFAULT_PAGE_SIZE = 10;

const getErrorMessage = (error, fallback) => {
    const data = error.response?.data;
    return (
        data?.error ||
        data?.message ||
        (typeof data === "string" ? data : null) ||
        fallback
    );
};

function HolidaysContent() {
    const { showNotification } = useNotification();

    const [holidays, setHolidays] = useState([]);
    const [totalElements, setTotalElements] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    const [searchTerm, setSearchTerm] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

    // create/edit modal
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState(null); // null = create
    const [formDate, setFormDate] = useState("");
    const [formName, setFormName] = useState("");
    const [saving, setSaving] = useState(false);

    // reset to page 1 on search change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, pageSize]);

    useEffect(() => {
        const controller = new AbortController();

        const load = async () => {
            try {
                setLoading(true);
                const { data } = await getHolidays({
                    search: searchTerm.trim(),
                    page: currentPage - 1,
                    size: pageSize,
                    signal: controller.signal
                });

                if (data.totalPages > 0 && currentPage > data.totalPages) {
                    setCurrentPage(data.totalPages);
                    return;
                }

                setHolidays(data.content || []);
                setTotalElements(data.totalElements || 0);
                setTotalPages(data.totalPages || 0);
            } catch (error) {
                if (isRequestCancelled(error)) return;
                showNotification(
                    getErrorMessage(error, "Unable to fetch holidays"),
                    "error"
                );
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };

        load();
        return () => controller.abort();
    }, [searchTerm, pageSize, currentPage, refreshKey, showNotification]);

    const openCreate = () => {
        setEditing(null);
        setFormDate("");
        setFormName("");
        setShowModal(true);
    };

    const openEdit = (h) => {
        setEditing(h);
        setFormDate(h.holidayDate);
        setFormName(h.name);
        setShowModal(true);
    };

    const closeModal = () => {
        if (saving) return;
        setShowModal(false);
        setEditing(null);
    };

    const handleSave = async () => {
        if (!formDate) {
            showNotification("Please pick a date.", "error");
            return;
        }
        if (!formName.trim()) {
            showNotification("Please enter a holiday name.", "error");
            return;
        }

        try {
            setSaving(true);
            const payload = { holidayDate: formDate, name: formName.trim() };

            if (editing) {
                await updateHoliday(editing.id, payload);
                showNotification("Holiday updated.", "success");
            } else {
                await createHoliday(payload);
                showNotification("Holiday added.", "success");
            }

            setShowModal(false);
            setEditing(null);
            setRefreshKey((k) => k + 1);
        } catch (error) {
            showNotification(
                getErrorMessage(error, "Unable to save holiday"),
                "error"
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (h) => {
        const ok = window.confirm(
            `Delete "${h.name}" on ${h.holidayDate}?`
        );
        if (!ok) return;

        try {
            await deleteHoliday(h.id);
            showNotification("Holiday deleted.", "success");
            setRefreshKey((k) => k + 1);
        } catch (error) {
            showNotification(
                getErrorMessage(error, "Unable to delete holiday"),
                "error"
            );
        }
    };

    return (
        <div className="holidays-page">
            <div className="holidays-page-header">
                <div>
                    <p className="dashboard-eyebrow">Admin Dashboard</p>
                    <h1>Holidays</h1>
                    <p className="holidays-page-subtitle">
                        Manage company holidays. Attendance OTP is disabled on
                        holidays and salary absent-day calculations skip them.
                    </p>
                </div>

                <button className="primary-btn" onClick={openCreate}>
                    Add Holiday
                </button>
            </div>

            <div className="holidays-card">
                <div className="holidays-card-header">
                    <div>
                        <h2>Holiday Calendar</h2>
                        <p>
                            {totalElements} holiday
                            {totalElements !== 1 ? "s" : ""}
                        </p>
                    </div>
                </div>

                <div className="holidays-filters">
                    <input
                        type="text"
                        className="holidays-search-input"
                        placeholder="Search by name..."
                        value={searchTerm}
                        maxLength={50}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {loading && holidays.length === 0 && (
                    <SkeletonTable rows={5} cols={3} />
                )}

                {holidays.length > 0 && (
                    <>
                        <div className="holidays-table-wrapper">
                            <table className="employee-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Name</th>
                                        <th style={{ textAlign: "right" }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {holidays.map((h) => (
                                        <tr key={h.id}>
                                            <td><strong>{h.holidayDate}</strong></td>
                                            <td>{h.name}</td>
                                            <td style={{ textAlign: "right" }}>
                                                <button
                                                    className="holidays-action-btn"
                                                    onClick={() => openEdit(h)}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    className="holidays-action-btn holidays-action-danger"
                                                    onClick={() => handleDelete(h)}
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="employee-table-footer">
                            <span>
                                Showing <strong>{holidays.length}</strong> of{" "}
                                <strong>{totalElements}</strong> holidays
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

                {!loading && holidays.length === 0 && (
                    <p className="no-attendance">
                        {searchTerm.trim()
                            ? "No holidays match the search."
                            : "No holidays yet. Click “Add Holiday” to create one."}
                    </p>
                )}
            </div>

            {showModal && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h2>{editing ? "Edit Holiday" : "Add Holiday"}</h2>

                        <div className="holidays-form-row">
                            <label>Date</label>
                            <input
                                type="date"
                                value={formDate}
                                onChange={(e) => setFormDate(e.target.value)}
                            />
                        </div>

                        <div className="holidays-form-row">
                            <label>Name</label>
                            <input
                                type="text"
                                value={formName}
                                maxLength={120}
                                placeholder="e.g. Republic Day"
                                onChange={(e) => setFormName(e.target.value)}
                            />
                        </div>

                        <div className="modal-buttons">
                            <button
                                className="cancel-btn"
                                onClick={closeModal}
                                disabled={saving}
                            >
                                Cancel
                            </button>
                            <button
                                className="save-btn"
                                onClick={handleSave}
                                disabled={saving}
                            >
                                {saving ? "Saving..." : editing ? "Save Changes" : "Add Holiday"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function HolidaysPage() {
    const { role } = useOutletContext();
    if (role !== "ADMIN") {
        return <Navigate to="/" replace />;
    }
    return <HolidaysContent />;
}

export default HolidaysPage;