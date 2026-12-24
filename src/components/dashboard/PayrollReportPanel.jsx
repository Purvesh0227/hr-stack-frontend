import { useEffect, useState } from "react";
import {
    getPayrollReport,
    downloadPayrollDisbursementCsv,
    downloadPayrollDeductionsCsv,
    isRequestCancelled
} from "../../services/api";
import { useNotification } from "../../contexts/NotificationContext";
import { formatCurrency, getMonthName } from "../../utils/salaryUtils";
import Loader from "../Loader";
import Pagination from "../Pagination";
import PageSizeSelect from "../PageSizeSelect";

function saveBlob(blob, name) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    window.URL.revokeObjectURL(url);
}

export default function PayrollReportsPanel() {
    const { showNotification } = useNotification();
    const now = new Date();
    const [month, setMonth] = useState(now.getMonth() || 12);
    const [year, setYear] = useState(
        now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear()
    );
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(false);
    const [downloading, setDownloading] = useState(null);
    const [disbursementPage, setDisbursementPage] = useState(1);
    const [disbursementPageSize, setDisbursementPageSize] = useState(10);
    const [deductionPage, setDeductionPage] = useState(1);
    const [deductionPageSize, setDeductionPageSize] = useState(10);

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        getPayrollReport(month, year, controller.signal)
            .then(({ data }) => {
                setReport(data && typeof data === "object" ? data : null);
            })
            .catch((err) => {
                if (isRequestCancelled(err)) return;
                setReport(null);
                showNotification(err.response?.data?.error || "Unable to load report", "error");
            })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [month, year, showNotification]);

    const downloadCsv = async (type) => {
        setDownloading(type);
        try {
            const res = type === "disbursement"
                ? await downloadPayrollDisbursementCsv(month, year)
                : await downloadPayrollDeductionsCsv(month, year);
            saveBlob(res.data, `payroll-${type}-${year}-${month}.csv`);
        } catch {
            showNotification("Unable to download CSV", "error");
        } finally {
            setDownloading(null);
        }
    };

    const summary = report?.summary || {};
    const disbursements = Array.isArray(report?.disbursements)
        ? report.disbursements
        : [];
    const deductions = Array.isArray(report?.deductions)
        ? report.deductions
        : [];
    const disbursementTotalPages = Math.ceil(
        disbursements.length / disbursementPageSize
    );
    const deductionTotalPages = Math.ceil(deductions.length / deductionPageSize);
    const pagedDisbursements = disbursements.slice(
        (disbursementPage - 1) * disbursementPageSize,
        disbursementPage * disbursementPageSize
    );
    const pagedDeductions = deductions.slice(
        (deductionPage - 1) * deductionPageSize,
        deductionPage * deductionPageSize
    );

    const handleMonthChange = (value) => {
        setMonth(Number(value));
        setDisbursementPage(1);
        setDeductionPage(1);
    };

    const handleYearChange = (value) => {
        setYear(Number(value));
        setDisbursementPage(1);
        setDeductionPage(1);
    };

    return (
        <div className="payroll-report-panel">
            <div className="payroll-report-controls">
                <select value={month} onChange={(e) => handleMonthChange(e.target.value)}>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                        <option key={m} value={m}>{getMonthName(m)}</option>
                    ))}
                </select>
                <select value={year} onChange={(e) => handleYearChange(e.target.value)}>
                    {[now.getFullYear(), now.getFullYear() - 1, now.getFullYear() - 2].map((y) => (
                        <option key={y} value={y}>{y}</option>
                    ))}
                </select>
                <button
                    className="secondary-btn"
                    onClick={() => downloadCsv("disbursement")}
                    disabled={downloading !== null}
                >
                    {downloading === "disbursement" ? "Downloading..." : "Download Disbursement CSV"}
                </button>
                <button
                    className="secondary-btn"
                    onClick={() => downloadCsv("deductions")}
                    disabled={downloading !== null}
                >
                    {downloading === "deductions" ? "Downloading..." : "Download Deduction CSV"}
                </button>
            </div>

            {loading ? (
                <Loader />
            ) : !report ? (
                <p className="payroll-empty">No data for the selected month.</p>
            ) : (
                <>
                    <div className="payroll-summary-grid">
                        <div className="payroll-summary-card">
                            <span>Employees</span>
                            <strong>{summary.employeeCount ?? 0}</strong>
                        </div>
                        <div className="payroll-summary-card">
                            <span>Gross</span>
                            <strong>{formatCurrency(summary.totalGross)}</strong>
                        </div>
                        <div className="payroll-summary-card">
                            <span>Deductions</span>
                            <strong>{formatCurrency(summary.totalDeductions)}</strong>
                        </div>
                        <div className="payroll-summary-card">
                            <span>Net</span>
                            <strong>{formatCurrency(summary.totalNet)}</strong>
                        </div>
                        <div className="payroll-summary-card">
                            <span>Avg Net</span>
                            <strong>{formatCurrency(summary.averageNet)}</strong>
                        </div>
                    </div>

                    <div className="payroll-table-block">
                        <h3>Disbursement List</h3>
                        {disbursements.length === 0 ? (
                            <p className="payroll-empty">No salary slips for this month.</p>
                        ) : (
                            <div className="payroll-table-scroll">
                                <table className="employee-table">
                                    <thead>
                                        <tr>
                                            <th>Employee ID</th>
                                            <th>Name</th>
                                            <th>Gross</th>
                                            <th>Deductions</th>
                                            <th>Net</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pagedDisbursements.map((r) => (
                                            <tr key={r.empId}>
                                                <td><strong>{r.empId}</strong></td>
                                                <td>{r.employeeName || "-"}</td>
                                                <td>{formatCurrency(r.grossSalary)}</td>
                                                <td>{formatCurrency(r.deduction)}</td>
                                                <td><strong>{formatCurrency(r.netSalary)}</strong></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        {disbursements.length > 0 && (
                            <div className="payroll-table-footer">
                                <span>
                                    Showing{" "}
                                    <strong>
                                        {(disbursementPage - 1) * disbursementPageSize + 1}
                                        {"-"}
                                        {Math.min(
                                            disbursementPage * disbursementPageSize,
                                            disbursements.length
                                        )}
                                    </strong>{" "}
                                    of <strong>{disbursements.length}</strong> employees
                                </span>
                                <div className="payroll-table-footer-controls">
                                    <PageSizeSelect
                                        value={disbursementPageSize}
                                        onChange={(size) => {
                                            setDisbursementPageSize(size);
                                            setDisbursementPage(1);
                                        }}
                                    />
                                    <Pagination
                                        currentPage={disbursementPage}
                                        totalPages={disbursementTotalPages}
                                        onPageChange={setDisbursementPage}
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="payroll-table-block">
                        <h3>Deduction Report</h3>
                        {deductions.length === 0 ? (
                            <p className="payroll-empty">No deductions for this month.</p>
                        ) : (
                            <div className="payroll-table-scroll">
                                <table className="employee-table">
                                    <thead>
                                        <tr>
                                            <th>Employee ID</th>
                                            <th>Name</th>
                                            <th>Total Deductions</th>
                                            <th>% of Gross</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pagedDeductions.map((r) => (
                                            <tr key={r.empId}>
                                                <td><strong>{r.empId}</strong></td>
                                                <td>{r.employeeName || "-"}</td>
                                                <td>{formatCurrency(r.totalDeduction)}</td>
                                                <td>{r.percentOfGross}%</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        {deductions.length > 0 && (
                            <div className="payroll-table-footer">
                                <span>
                                    Showing{" "}
                                    <strong>
                                        {(deductionPage - 1) * deductionPageSize + 1}
                                        {"-"}
                                        {Math.min(
                                            deductionPage * deductionPageSize,
                                            deductions.length
                                        )}
                                    </strong>{" "}
                                    of <strong>{deductions.length}</strong> employees
                                </span>
                                <div className="payroll-table-footer-controls">
                                    <PageSizeSelect
                                        value={deductionPageSize}
                                        onChange={(size) => {
                                            setDeductionPageSize(size);
                                            setDeductionPage(1);
                                        }}
                                    />
                                    <Pagination
                                        currentPage={deductionPage}
                                        totalPages={deductionTotalPages}
                                        onPageChange={setDeductionPage}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}