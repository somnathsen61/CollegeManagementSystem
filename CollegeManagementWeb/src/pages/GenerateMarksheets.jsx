import { useEffect, useState } from "react";
import api from "../utils/api";
import toast from "../components/Toast";
import { generateMarksheetPDF } from "../utils/pdfGenerator";

export default function GenerateMarksheets() {
    const [departments, setDepartments] = useState([]);
    const [filters, setFilters] = useState({ deptId: "", sem: "" });
    const [studentsReady, setStudentsReady] = useState([]);
    const [loading, setLoading] = useState(false);
    const [generatingId, setGeneratingId] = useState(null);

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

    // Fetch the Validation Engine Data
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

    // This runs when Admin clicks "Generate PDF"
    const handleGeneratePDF = async (studentId, sem, isReady) => {
        if (!isReady) {
            toast.error("Cannot generate marksheet — not all marks have been submitted yet.");
            return;
        }

        setGeneratingId(studentId);
        try {
            // 1. Publish grades (IsPublished = true)
            await api.post(`/api/StudentGrades/publish/${studentId}/${sem}`);

            // 2. Fetch Marksheet Data
            const res = await api.get(`/api/StudentGrades/marksheet?studentId=${studentId}&sem=${sem}`);

            // 3. Generate and Download PDF
            generateMarksheetPDF(res.data);

            toast.success("Marksheet generated and results published to Student Portal!");

            // Refresh status badges
            const updated = studentsReady.map(s =>
                (s.studentID || s.studentId) === studentId ? { ...s, _published: true } : s
            );
            setStudentsReady(updated);
        } catch (err) {
            console.error("Error generating PDF or publishing", err);
            toast.error("Failed to generate PDF or publish results.");
        } finally {
            setGeneratingId(null);
        }
    };

    return (
        <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-gray-800 mb-1">Marksheet Generation Engine</h1>
            <p className="text-gray-500 text-sm mb-8">Validate grading completeness before publishing official marksheets.</p>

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
                    <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                        <h2 className="font-bold text-gray-800">Grading Readiness Report</h2>
                        <span className="text-sm text-gray-500">{studentsReady.length} student(s)</span>
                    </div>
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-gray-200 text-xs uppercase text-gray-500 tracking-wider">
                            <tr>
                                <th className="px-6 py-3 font-semibold">Roll No</th>
                                <th className="px-6 py-3 font-semibold">Student Name</th>
                                <th className="px-6 py-3 font-semibold text-center">Grading Progress</th>
                                <th className="px-6 py-3 font-semibold text-center">Status</th>
                                <th className="px-6 py-3 font-semibold text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {studentsReady.map((student) => {
                                const sId = student.studentID || student.studentId;
                                const isGenerating = generatingId === sId;
                                const pct = student.totalSubjects > 0
                                    ? Math.round((student.gradedSubjects / student.totalSubjects) * 100)
                                    : 0;

                                return (
                                    <tr key={sId} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 font-medium text-gray-900 font-mono">{student.enrollmentNo}</td>
                                        <td className="px-6 py-4 text-gray-700">{student.studentName}</td>

                                        <td className="px-6 py-4 text-center">
                                            <div className="flex flex-col items-center gap-1">
                                                <span className="text-xs text-gray-500">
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

                                        <td className="px-6 py-4 text-center">
                                            {student._published ? (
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

                                        <td className="px-6 py-4 text-center">
                                            <button
                                                onClick={() => handleGeneratePDF(sId, filters.sem, student.isReady)}
                                                disabled={!student.isReady || isGenerating}
                                                className={`px-4 py-1.5 rounded-lg font-bold text-xs transition-colors ${
                                                    student.isReady && !isGenerating
                                                        ? "bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
                                                        : "bg-gray-100 text-gray-400 cursor-not-allowed"
                                                }`}
                                            >
                                                {isGenerating ? "⏳ Generating..." : "📄 Generate PDF"}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
