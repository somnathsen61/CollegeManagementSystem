import { useEffect, useState } from "react";
import api from "../utils/api";
import toast from "../components/Toast";
import { generateMarksheetPDF, generateMarksheetPDFBase64 } from "../utils/pdfGenerator";

export default function GenerateMarksheets() {
    const [departments, setDepartments] = useState([]);
    const [filters, setFilters] = useState({ deptId: "", sem: "" });
    const [studentsReady, setStudentsReady] = useState([]);
    const [loading, setLoading] = useState(false);
    const [generatingId, setGeneratingId] = useState(null);
    const [sendingId, setSendingId] = useState(null);

    // Load Departments for the dropdown
    useEffect(() => {
        const fetchDepts = async () => {
            try {
                const res = await api.get("/api/Departments");
                setDepartments(Array.isArray(res.data) ? res.data : res.data.data || []);
            } catch (err) {
                console.error("Failed to load departments", err);
                toast.error("Failed to load departments.");
            }
        };
        fetchDepts();
    }, []);

    // Fetch the Validation Engine Data (includes persisted IsPublished + MarksheetDelivery status)
    const handleSearch = async () => {
        if (!filters.deptId || !filters.sem) {
            toast.error("Please select both Department and Semester.");
            return;
        }

        setLoading(true);
        try {
            const res = await api.get(`/api/StudentGrades/readiness?deptId=${filters.deptId}&sem=${filters.sem}`);
            setStudentsReady(res.data);
            if (res.data.length === 0) {
                toast.info("No students found for this department and semester.");
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to fetch readiness data.");
        } finally {
            setLoading(false);
        }
    };

    const formatSentDate = (isoString) => {
        if (!isoString) return "";
        // Ensure UTC timestamps without 'Z' are treated as UTC
        const normalized = /[zZ]|[+-]\d{2}:\d{2}$/.test(isoString) ? isoString : `${isoString}Z`;
        const date = new Date(normalized);
        if (Number.isNaN(date.getTime())) return "";
        return date.toLocaleString(undefined, {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    // Publish + Download PDF
    const handleGeneratePDF = async (studentId, sem, isReady) => {
        if (!isReady) {
            toast.error("Cannot generate marksheet — not all marks have been submitted yet.");
            return;
        }

        setGeneratingId(studentId);
        try {
            await api.post(`/api/StudentGrades/publish/${studentId}/${sem}`);
            const res = await api.get(`/api/StudentGrades/marksheet?studentId=${studentId}&sem=${sem}`);
            generateMarksheetPDF(res.data);

            toast.success("Marksheet generated and results published to Student Portal!");

            setStudentsReady(prev =>
                prev.map(s =>
                    (s.studentID || s.studentId) === studentId ? { ...s, isPublished: true } : s
                )
            );
        } catch (err) {
            console.error("Error generating PDF or publishing", err);
            toast.error("Failed to generate PDF or publish results.");
        } finally {
            setGeneratingId(null);
        }
    };

    // Publish (if needed) + Email Marksheet PDF + Persist Delivery Tracking
    const handleSendEmail = async (student) => {
        const studentId = student.studentID || student.studentId;

        if (!student.isReady) {
            toast.error("Cannot email marksheet — not all marks have been submitted yet.");
            return;
        }
        if (!student.email) {
            toast.error(`No email address is registered for ${student.studentName}.`);
            return;
        }
        if (student.isEmailSent) {
            const ok = window.confirm(
                `A marksheet was already sent to ${student.emailSentTo || student.email} (${student.emailSentCount} time(s)). Send it again?`
            );
            if (!ok) return;
        }

        setSendingId(studentId);
        try {
            const semNum = parseInt(filters.sem, 10);

            // 1. Fetch official marksheet data and build exact same PDF in memory
            const marksheetRes = await api.get(`/api/StudentGrades/marksheet?studentId=${studentId}&sem=${semNum}`);
            const { base64, fileName } = generateMarksheetPDFBase64(marksheetRes.data);

            // 2. Send PDF to backend to email & record delivery status in DB
            const sendRes = await api.post("/api/StudentGrades/send-marksheet", {
                studentId,
                semester: semNum,
                pdfBase64: base64,
                fileName,
                publishIfNeeded: true,
            });

            const data = sendRes.data;
            if (data.deliveredViaSmtp === false) {
                toast.warning(data.message || "Processed (SMTP not configured — logged in API console).");
            } else {
                toast.success(data.message || `Marksheet emailed to ${student.email}!`);
            }

            // 3. Update row immediately with persisted delivery fields
            setStudentsReady(prev =>
                prev.map(s =>
                    (s.studentID || s.studentId) === studentId
                        ? {
                              ...s,
                              isPublished: true,
                              isEmailSent: true,
                              emailSentAt: data.emailSentAt,
                              emailSentTo: data.emailSentTo,
                              emailSentCount: data.emailSentCount,
                          }
                        : s
                )
            );
        } catch (err) {
            console.error("Error sending marksheet email", err);
            const msg = typeof err.response?.data === "string"
                ? err.response.data
                : "Failed to send marksheet email.";
            toast.error(msg);
        } finally {
            setSendingId(null);
        }
    };

    const sentCount = studentsReady.filter(s => s.isEmailSent).length;
    const readyCount = studentsReady.filter(s => s.isReady).length;

    return (
        <div className="max-w-7xl mx-auto">
            <h1 className="text-3xl font-bold text-gray-800 mb-1">Marksheet Generation Engine</h1>
            <p className="text-gray-500 text-sm mb-8">
                Validate grading completeness, publish official marksheets, and email PDFs to students with delivery tracking.
            </p>

            {/* Filter Section */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-8 flex items-end gap-4 flex-wrap">
                <div className="flex-1 min-w-40">
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Course / Department</label>
                    <select
                        className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                        value={filters.deptId}
                        onChange={(e) => setFilters({ ...filters, deptId: e.target.value })}
                    >
                        <option value="">-- Select Course --</option>
                        {departments.map(d => (
                            <option key={d.departmentId} value={d.departmentId}>
                                {d.departmentName} ({d.departmentCode})
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex-1 min-w-32">
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Semester</label>
                    <select
                        className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                        value={filters.sem}
                        onChange={(e) => setFilters({ ...filters, sem: e.target.value })}
                    >
                        <option value="">-- Select Sem --</option>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                            <option key={s} value={s}>Semester {s}</option>
                        ))}
                    </select>
                </div>

                <button
                    onClick={handleSearch}
                    disabled={loading}
                    className="bg-slate-800 text-white px-8 py-2.5 rounded-lg font-bold hover:bg-slate-700 transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                    {loading ? "Checking..." : "🔍 Check Status"}
                </button>
            </div>

            {/* Validation Table */}
            {studentsReady.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200">
                    <div className="px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-bold text-gray-800">Grading Readiness &amp; Email Delivery Report</h2>
                        <div className="flex items-center gap-3 text-xs font-semibold">
                            <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
                                {studentsReady.length} student(s)
                            </span>
                            <span className="bg-green-100 text-green-700 px-2.5 py-1 rounded-full">
                                {readyCount} ready
                            </span>
                            <span className="bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-full">
                                {sentCount} emailed
                            </span>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 border-b border-gray-200 text-xs uppercase text-gray-500 tracking-wider">
                                <tr>
                                    <th className="px-5 py-3 font-semibold">Roll No</th>
                                    <th className="px-5 py-3 font-semibold">Student</th>
                                    <th className="px-5 py-3 font-semibold text-center">Grading Progress</th>
                                    <th className="px-5 py-3 font-semibold text-center">Result Status</th>
                                    <th className="px-5 py-3 font-semibold text-center">Email Status</th>
                                    <th className="px-5 py-3 font-semibold text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {studentsReady.map((student) => {
                                    const sId = student.studentID || student.studentId;
                                    const isGenerating = generatingId === sId;
                                    const isSending = sendingId === sId;
                                    const pct = student.totalSubjects > 0
                                        ? Math.round((student.gradedSubjects / student.totalSubjects) * 100)
                                        : 0;
                                    const canSendEmail = student.isReady && Boolean(student.email) && !isSending;

                                    return (
                                        <tr key={sId} className="hover:bg-gray-50">
                                            <td className="px-5 py-4 font-medium text-gray-900 font-mono whitespace-nowrap">
                                                {student.enrollmentNo}
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-medium text-gray-800">{student.studentName}</p>
                                                <p className="text-xs text-gray-400">
                                                    {student.email || "No email registered"}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4 text-center">
                                                <div className="flex flex-col items-center gap-1">
                                                    <span className="text-xs text-gray-500 whitespace-nowrap">
                                                        <span className="font-bold text-gray-800">{student.gradedSubjects}</span>
                                                        {" / "}{student.totalSubjects} subjects
                                                    </span>
                                                    <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full rounded-full transition-all ${pct === 100 ? "bg-green-500" : "bg-amber-400"}`}
                                                            style={{ width: `${pct}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-5 py-4 text-center whitespace-nowrap">
                                                {student.isPublished ? (
                                                    <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold uppercase">
                                                        ✓ Published
                                                    </span>
                                                ) : student.isReady ? (
                                                    <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold uppercase">
                                                        ✅ Ready
                                                    </span>
                                                ) : (
                                                    <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-bold uppercase">
                                                        ⏳ Pending
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-5 py-4 text-center whitespace-nowrap">
                                                {student.isEmailSent ? (
                                                    <div className="flex flex-col items-center gap-0.5">
                                                        <span
                                                            className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold"
                                                            title={`Sent to ${student.emailSentTo || student.email}`}
                                                        >
                                                            ✉️ Sent{student.emailSentCount > 1 ? ` (${student.emailSentCount}×)` : ""}
                                                        </span>
                                                        {student.emailSentAt && (
                                                            <span className="text-[11px] text-gray-400">
                                                                {formatSentDate(student.emailSentAt)}
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="bg-gray-100 text-gray-500 px-3 py-1 rounded-full text-xs font-semibold">
                                                        Not Sent
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-5 py-4 text-center whitespace-nowrap">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button
                                                        onClick={() => handleGeneratePDF(sId, filters.sem, student.isReady)}
                                                        disabled={!student.isReady || isGenerating}
                                                        className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-colors ${
                                                            student.isReady && !isGenerating
                                                                ? "bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
                                                                : "bg-gray-100 text-gray-400 cursor-not-allowed"
                                                        }`}
                                                    >
                                                        {isGenerating ? "⏳ Generating..." : "📄 PDF"}
                                                    </button>

                                                    <button
                                                        onClick={() => handleSendEmail(student)}
                                                        disabled={!canSendEmail}
                                                        title={
                                                            !student.isReady
                                                                ? "All marks must be submitted before emailing."
                                                                : !student.email
                                                                    ? "Student has no registered email address."
                                                                    : student.isEmailSent
                                                                        ? "Resend marksheet PDF via email"
                                                                        : "Send marksheet PDF via email"
                                                        }
                                                        className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-colors ${
                                                            canSendEmail
                                                                ? student.isEmailSent
                                                                    ? "bg-slate-700 text-white hover:bg-slate-800 shadow-sm"
                                                                    : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
                                                                : "bg-gray-100 text-gray-400 cursor-not-allowed"
                                                        }`}
                                                    >
                                                        {isSending
                                                            ? "⏳ Sending..."
                                                            : student.isEmailSent
                                                                ? "🔁 Resend"
                                                                : "✉️ Send Email"}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
