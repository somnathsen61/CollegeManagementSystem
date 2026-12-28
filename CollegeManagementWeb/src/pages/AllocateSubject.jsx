import { useEffect, useState } from "react";
import api from "../utils/api";
import { useNavigate } from "react-router-dom";
import toast from "../components/Toast";

export default function AllocateSubject() {
    const navigate = useNavigate();
    const [teachers, setTeachers] = useState([]);
    const [allSubjects, setAllSubjects] = useState([]);
    const [filteredSubjects, setFilteredSubjects] = useState([]);

    const [form, setForm] = useState({
        teacherId: "",
        subjectId: "",
        academicYear: "2025-2026",
        semesterType: "Odd",
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [tRes, sRes] = await Promise.all([
                    api.get("/api/Teachers"),
                    api.get("/api/Subjects"),
                ]);
                setTeachers(Array.isArray(tRes.data) ? tRes.data : tRes.data.data || []);
                setAllSubjects(Array.isArray(sRes.data) ? sRes.data : sRes.data.data || []);
            } catch (err) {
                toast.error("Failed to load data. Please refresh.");
                console.error("Error loading data", err);
            }
        };
        fetchData();
    }, []);

    // When teacher changes, filter subjects by that teacher's department
    const handleTeacherChange = (e) => {
        const selectedTeacherId = parseInt(e.target.value);
        setForm({ ...form, teacherId: selectedTeacherId, subjectId: "" });

        if (!selectedTeacherId) {
            setFilteredSubjects([]);
            return;
        }

        const selectedTeacher = teachers.find(t => {
            const tId = t.teacherId || t.teacherID || t.TeacherID;
            return tId === selectedTeacherId;
        });

        if (selectedTeacher) {
            const deptId = selectedTeacher.departmentId || selectedTeacher.departmentID || selectedTeacher.DepartmentID;
            const deptSubjects = allSubjects.filter(s => {
                const sDeptId = s.departmentId || s.departmentID || s.DepartmentID;
                return sDeptId === deptId;
            });
            setFilteredSubjects(deptSubjects);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.teacherId || !form.subjectId) {
            toast.error("Please select both a Teacher and a Subject.");
            return;
        }

        try {
            const payload = {
                teacherID: parseInt(form.teacherId),
                subjectID: parseInt(form.subjectId),
                academicYear: form.academicYear,
                semesterType: form.semesterType,
            };
            await api.post("/api/TeacherSubjectAllocations", payload);
            toast.success("Subject assigned successfully!");
            navigate("/dashboard");
        } catch (err) {
            const errMsg = err.response?.data;
            if (typeof errMsg === "string") {
                toast.error(errMsg);
            } else {
                toast.error("Failed to assign subject. It may already be assigned.");
            }
            console.error("Assignment Error:", errMsg || err);
        }
    };

    return (
        <div className="max-w-2xl mx-auto">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Assign Subject to Teacher</h1>
            <p className="text-gray-500 mb-8 text-sm">Subjects are automatically filtered by the selected teacher's department.</p>

            <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Select Teacher</label>
                        <select
                            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                            onChange={handleTeacherChange}
                            required
                            value={form.teacherId}
                        >
                            <option value="">-- Select Teacher --</option>
                            {teachers.map(t => {
                                const tId = t.teacherId || t.teacherID || t.TeacherID;
                                const tEmpId = t.employeeId || t.employeeID || t.EmployeeID;
                                const deptCode = t.department?.departmentCode || "";
                                return (
                                    <option key={tId} value={tId}>
                                        {t.firstName} {t.lastName} ({tEmpId}) {deptCode ? `— ${deptCode}` : ""}
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                            Select Subject
                            {form.teacherId && filteredSubjects.length === 0 && (
                                <span className="text-orange-500 font-normal ml-2 text-xs">(No subjects found for this teacher's department)</span>
                            )}
                        </label>
                        <select
                            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none disabled:bg-gray-50 disabled:text-gray-400"
                            onChange={(e) => setForm({ ...form, subjectId: parseInt(e.target.value) })}
                            required
                            value={form.subjectId}
                            disabled={!form.teacherId}
                        >
                            <option value="">-- Select Subject --</option>
                            {filteredSubjects.map(s => {
                                const sId = s.subjectId || s.subjectID || s.SubjectID;
                                return (
                                    <option key={sId} value={sId}>
                                        {s.subjectName} ({s.subjectCode}) — Sem {s.semester}
                                    </option>
                                );
                            })}
                        </select>
                        {!form.teacherId && (
                            <p className="text-xs text-gray-400 mt-1">Select a teacher first to see available subjects.</p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Academic Year</label>
                            <input
                                type="text"
                                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                value={form.academicYear}
                                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                                placeholder="e.g. 2025-2026"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Semester Type</label>
                            <select
                                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                value={form.semesterType}
                                onChange={(e) => setForm({ ...form, semesterType: e.target.value })}
                            >
                                <option value="Odd">Odd (1,3,5,7)</option>
                                <option value="Even">Even (2,4,6,8)</option>
                            </select>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition-colors shadow-sm mt-2"
                    >
                        🔗 Assign Subject
                    </button>
                </form>
            </div>
        </div>
    );
}
