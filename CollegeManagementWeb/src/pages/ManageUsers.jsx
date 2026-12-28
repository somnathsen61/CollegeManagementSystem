import { useEffect, useState } from "react";
import api from "../utils/api";
import toast from "../components/Toast";
import { TableRowSkeleton } from "../components/LoadingSkeleton";

export default function ManageUsers() {
    const [activeTab, setActiveTab] = useState("students");
    const [students, setStudents] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [deptFilter, setDeptFilter] = useState("");

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const [sRes, tRes, dRes] = await Promise.all([
                    api.get("/api/Students"),
                    api.get("/api/Teachers"),
                    api.get("/api/Departments"),
                ]);
                setStudents(Array.isArray(sRes.data) ? sRes.data : sRes.data.data || []);
                setTeachers(Array.isArray(tRes.data) ? tRes.data : tRes.data.data || []);
                setDepartments(Array.isArray(dRes.data) ? dRes.data : dRes.data.data || []);
            } catch (err) {
                toast.error("Failed to load users.");
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, []);

    const getDeptName = (deptId) => {
        const d = departments.find(d => (d.departmentId || d.departmentID) === deptId);
        return d ? `${d.departmentName} (${d.departmentCode})` : "—";
    };

    const filteredStudents = students.filter(s => {
        const q = searchQuery.toLowerCase();
        const matchesSearch = !q || s.firstName?.toLowerCase().includes(q) || s.lastName?.toLowerCase().includes(q) || s.enrollmentNo?.toLowerCase().includes(q);
        const matchesDept = !deptFilter || (s.departmentId || s.departmentID) === parseInt(deptFilter);
        return matchesSearch && matchesDept;
    });

    const filteredTeachers = teachers.filter(t => {
        const q = searchQuery.toLowerCase();
        const matchesSearch = !q || t.firstName?.toLowerCase().includes(q) || t.lastName?.toLowerCase().includes(q) || (t.employeeId || t.employeeID)?.toLowerCase().includes(q);
        const matchesDept = !deptFilter || (t.departmentId || t.departmentID) === parseInt(deptFilter);
        return matchesSearch && matchesDept;
    });

    const TabButton = ({ id, label, count }) => (
        <button
            onClick={() => setActiveTab(id)}
            className={`px-5 py-2.5 text-sm font-semibold rounded-lg transition-all ${activeTab === id ? "bg-white text-blue-600 shadow-sm border border-gray-200" : "text-gray-500 hover:text-gray-700"}`}
        >
            {label} <span className={`ml-1.5 text-xs px-2 py-0.5 rounded-full ${activeTab === id ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-500"}`}>{count}</span>
        </button>
    );

    return (
        <div className="max-w-7xl mx-auto">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-800">Manage Users</h1>
                <p className="text-gray-500 text-sm mt-1">View and search all registered students and teachers.</p>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6 flex flex-wrap gap-3 items-center">
                <input
                    type="text"
                    placeholder="Search by name or ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1 min-w-48 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                    <option value="">All Departments</option>
                    {departments.map(d => (
                        <option key={d.departmentId || d.departmentID} value={d.departmentId || d.departmentID}>
                            {d.departmentName} ({d.departmentCode})
                        </option>
                    ))}
                </select>
                {(searchQuery || deptFilter) && (
                    <button onClick={() => { setSearchQuery(""); setDeptFilter(""); }}
                        className="text-sm text-gray-400 hover:text-red-500 transition">
                        ✕ Clear
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div className="bg-gray-100 p-1 rounded-xl inline-flex gap-1 mb-6">
                <TabButton id="students" label="🎓 Students" count={filteredStudents.length} />
                <TabButton id="teachers" label="👨‍🏫 Teachers" count={filteredTeachers.length} />
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {loading ? (
                    <table className="w-full"><tbody>{[...Array(5)].map((_, i) => <TableRowSkeleton key={i} cols={5} />)}</tbody></table>
                ) : activeTab === "students" ? (
                    filteredStudents.length === 0 ? (
                        <div className="p-16 text-center">
                            <div className="text-5xl mb-3">🎓</div>
                            <p className="text-gray-500">{searchQuery ? "No students match your search." : "No students registered yet."}</p>
                        </div>
                    ) : (
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 border-b border-gray-200 text-xs uppercase text-gray-500 tracking-wider">
                                <tr>
                                    <th className="px-5 py-3">Enrollment No</th>
                                    <th className="px-5 py-3">Name</th>
                                    <th className="px-5 py-3">Department</th>
                                    <th className="px-5 py-3 text-center">Semester</th>
                                    <th className="px-5 py-3">Program</th>
                                    <th className="px-5 py-3 text-center">Batch</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filteredStudents.map(s => {
                                    const sId = s.studentId || s.studentID;
                                    const deptId = s.departmentId || s.departmentID;
                                    return (
                                        <tr key={sId} className="hover:bg-gray-50">
                                            <td className="px-5 py-3 font-mono text-gray-700 font-medium">{s.enrollmentNo}</td>
                                            <td className="px-5 py-3 font-medium text-gray-800">{s.firstName} {s.lastName}</td>
                                            <td className="px-5 py-3 text-gray-500">{getDeptName(deptId)}</td>
                                            <td className="px-5 py-3 text-center">
                                                <span className="bg-blue-50 text-blue-700 text-xs font-bold px-2 py-0.5 rounded">{s.currentSemester}</span>
                                            </td>
                                            <td className="px-5 py-3 text-gray-500">{s.program}</td>
                                            <td className="px-5 py-3 text-center text-gray-500">{s.batchYear}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )
                ) : (
                    filteredTeachers.length === 0 ? (
                        <div className="p-16 text-center">
                            <div className="text-5xl mb-3">👨‍🏫</div>
                            <p className="text-gray-500">{searchQuery ? "No teachers match your search." : "No teachers registered yet."}</p>
                        </div>
                    ) : (
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 border-b border-gray-200 text-xs uppercase text-gray-500 tracking-wider">
                                <tr>
                                    <th className="px-5 py-3">Employee ID</th>
                                    <th className="px-5 py-3">Name</th>
                                    <th className="px-5 py-3">Department</th>
                                    <th className="px-5 py-3">Designation</th>
                                    <th className="px-5 py-3">Phone</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filteredTeachers.map(t => {
                                    const tId = t.teacherId || t.teacherID;
                                    const deptId = t.departmentId || t.departmentID;
                                    const empId = t.employeeId || t.employeeID;
                                    return (
                                        <tr key={tId} className="hover:bg-gray-50">
                                            <td className="px-5 py-3 font-mono text-gray-700 font-medium">{empId}</td>
                                            <td className="px-5 py-3 font-medium text-gray-800">{t.firstName} {t.lastName}</td>
                                            <td className="px-5 py-3 text-gray-500">{getDeptName(deptId)}</td>
                                            <td className="px-5 py-3 text-gray-500">{t.designation || "—"}</td>
                                            <td className="px-5 py-3 text-gray-500">{t.phone || "—"}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )
                )}
            </div>
            <p className="text-xs text-gray-400 mt-3 text-right">
                Showing {activeTab === "students" ? filteredStudents.length : filteredTeachers.length} of {activeTab === "students" ? students.length : teachers.length}
            </p>
        </div>
    );
}
