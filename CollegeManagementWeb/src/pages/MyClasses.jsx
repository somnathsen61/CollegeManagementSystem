import { useEffect, useState } from "react";
import api from "../utils/api";
import { useNavigate } from "react-router-dom";
import { CardSkeleton } from "../components/LoadingSkeleton";

export default function MyClasses() {
    const [classes, setClasses] = useState([]);
    const [progress, setProgress] = useState({});
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchClasses = async () => {
            try {
                const userId = localStorage.getItem("userId");
                const profileRes = await api.get(`/api/Teachers/user/${userId}`);
                const teacherId = profileRes.data.teacherId || profileRes.data.teacherID;

                if (!teacherId) {
                    console.error("Could not find TeacherId in profile response!");
                    return;
                }

                const classesRes = await api.get(`/api/TeacherSubjectAllocations/teacher/${teacherId}`);
                const allocations = Array.isArray(classesRes.data) ? classesRes.data : [];
                setClasses(allocations);

                // Fetch grading progress for each assigned class in parallel (F9)
                const progressResults = {};
                await Promise.all(
                    allocations.map(async (cls) => {
                        const validId = cls.allocationId || cls.allocationID || cls.AllocationID;
                        try {
                            const [studentsRes, gradesRes] = await Promise.all([
                                api.get(`/api/Students/filter?deptId=${cls.departmentId}&sem=${cls.semester}`).catch(() => ({ data: [] })),
                                api.get(`/api/StudentGrades/class/${cls.subjectId}/${cls.semester}`).catch(() => ({ data: [] })),
                            ]);
                            const total = studentsRes.data?.length || 0;
                            const graded = (gradesRes.data || []).filter(g => g.totalMarks != null).length;
                            progressResults[validId] = { total, graded };
                        } catch (err) {
                            progressResults[validId] = { total: 0, graded: 0 };
                        }
                    })
                );
                setProgress(progressResults);
            } catch (error) {
                console.error("Error fetching classes", error);
            } finally {
                setLoading(false);
            }
        };
        fetchClasses();
    }, []);

    const checkIsLab = (code) => {
        if (!code) return false;
        const digits = code.match(/\d/g);
        return digits && digits.length >= 3 && parseInt(digits[2], 10) >= 7;
    };

    if (loading) return (
        <div className="max-w-6xl mx-auto">
            <div className="h-8 bg-gray-200 rounded w-56 mb-8 animate-pulse"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <CardSkeleton /><CardSkeleton /><CardSkeleton />
            </div>
        </div>
    );

    return (
        <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">My Assigned Classes</h1>
                    <p className="text-gray-500 text-sm mt-1">Review your allocated subjects and track grading progress.</p>
                </div>
                <span className="bg-blue-100 text-blue-800 text-sm font-bold px-3 py-1 rounded-full">
                    {classes.length} {classes.length === 1 ? "Class" : "Classes"}
                </span>
            </div>

            {classes.length === 0 ? (
                <div className="bg-white p-16 rounded-xl shadow-sm text-center border border-gray-100">
                    <div className="text-5xl mb-4">📭</div>
                    <p className="text-gray-500 font-medium">You have not been assigned any subjects yet.</p>
                    <p className="text-gray-400 text-sm mt-1">Contact your administrator to get subjects assigned.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {classes.map((cls) => {
                        const validId = cls.allocationId || cls.allocationID || cls.AllocationID;
                        const isLab = checkIsLab(cls.subjectCode);
                        const stat = progress[validId];
                        const total = stat?.total || 0;
                        const graded = stat?.graded || 0;
                        const pct = total > 0 ? Math.round((graded / total) * 100) : 0;
                        const isComplete = total > 0 && graded === total;

                        return (
                            <div key={validId} className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-all duration-200 border border-gray-100 flex flex-col">
                                <div className={`h-2 ${isLab ? "bg-orange-500" : "bg-blue-600"}`}></div>
                                <div className="p-6 flex flex-col flex-1">
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="flex-1 min-w-0 pr-2">
                                            <h2 className="text-base font-bold text-gray-800 leading-tight">{cls.subjectName}</h2>
                                            <p className="text-xs text-gray-400 font-mono mt-0.5">{cls.subjectCode}</p>
                                        </div>
                                        <div className="flex flex-col gap-1 items-end">
                                            <span className="bg-slate-100 text-slate-700 text-xs font-bold px-2 py-0.5 rounded whitespace-nowrap">{cls.department}</span>
                                            {isLab && (
                                                <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2 py-0.5 rounded">Lab</span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-1.5 text-sm text-gray-500 mb-4">
                                        <div className="flex justify-between">
                                            <span>Semester</span>
                                            <span className="font-semibold text-gray-800">Sem {cls.semester}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span>Session</span>
                                            <span className="font-semibold text-gray-800">{cls.semesterType} {cls.academicYear}</span>
                                        </div>
                                    </div>

                                    {/* Grading Progress Indicator (F9) */}
                                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 mb-5">
                                        <div className="flex justify-between items-center text-xs mb-1.5">
                                            <span className="font-medium text-gray-600">Grading Progress</span>
                                            <span className={`font-bold ${isComplete ? "text-green-600" : pct > 0 ? "text-amber-600" : "text-gray-400"}`}>
                                                {stat ? `${graded} / ${total} (${pct}%)` : "Checking..."}
                                            </span>
                                        </div>
                                        <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-500 ${isComplete ? "bg-green-500" : pct > 0 ? "bg-blue-600" : "bg-gray-300"}`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => navigate(`/grade-entry/${validId}`)}
                                        className="w-full bg-slate-800 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-slate-700 active:bg-slate-900 transition-colors mt-auto flex items-center justify-center gap-2"
                                    >
                                        <span>✏️</span> {isComplete ? "Review / Edit Marks" : "Enter Marks"}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
