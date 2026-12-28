import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import { StatCardSkeleton } from "../components/LoadingSkeleton";

function StatCard({ title, value, icon, colorClass, subtitle }) {
    return (
        <div className={`bg-white p-6 rounded-xl shadow-sm border-l-4 ${colorClass} flex flex-col justify-center`}>
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-gray-500 uppercase text-xs font-bold tracking-wider">{title}</h3>
                <span className="text-2xl">{icon}</span>
            </div>
            <p className="text-4xl font-extrabold text-slate-800">{value ?? "—"}</p>
            {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        </div>
    );
}

export default function Dashboard() {
    const [role, setRole] = useState("");
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [userName, setUserName] = useState("");

    useEffect(() => {
        const fetchDashboardData = async () => {
            const currentRole = localStorage.getItem("role");
            const userId = localStorage.getItem("userId");
            setRole(currentRole);

            try {
                if (currentRole === "Admin") {
                    setUserName("Administrator");
                    const [sRes, tRes, dRes, subRes] = await Promise.all([
                        api.get("/api/Students").catch(() => ({ data: [] })),
                        api.get("/api/Teachers").catch(() => ({ data: [] })),
                        api.get("/api/Departments").catch(() => ({ data: [] })),
                        api.get("/api/Subjects").catch(() => ({ data: [] })),
                    ]);
                    setStats({
                        students: Array.isArray(sRes.data) ? sRes.data.length : (sRes.data?.data?.length ?? 0),
                        teachers: Array.isArray(tRes.data) ? tRes.data.length : (tRes.data?.data?.length ?? 0),
                        departments: Array.isArray(dRes.data) ? dRes.data.length : 0,
                        subjects: Array.isArray(subRes.data) ? subRes.data.length : 0,
                    });
                } else if (currentRole === "Teacher") {
                    const tRes = await api.get(`/api/Teachers/user/${userId}`);
                    const teacher = tRes.data;
                    setUserName(`${teacher.firstName} ${teacher.lastName}`);
                    const tId = teacher.teacherId || teacher.teacherID;
                    const [allocRes, sRes, dRes] = await Promise.all([
                        api.get(`/api/TeacherSubjectAllocations/teacher/${tId}`).catch(() => ({ data: [] })),
                        api.get("/api/Students").catch(() => ({ data: [] })),
                        api.get("/api/Departments").catch(() => ({ data: [] })),
                    ]);
                    setStats({
                        myClasses: allocRes.data?.length || 0,
                        globalStudents: Array.isArray(sRes.data) ? sRes.data.length : (sRes.data?.data?.length ?? 0),
                        departments: Array.isArray(dRes.data) ? dRes.data.length : 0,
                    });
                } else if (currentRole === "Student") {
                    const sProfileRes = await api.get(`/api/Students/user/${userId}`);
                    const student = sProfileRes.data;
                    setUserName(`${student.firstName} ${student.lastName}`);
                    const sId = student.studentId || student.studentID;
                    const gradesRes = await api.get(`/api/StudentGrades/student/${sId}`).catch(() => ({ data: [] }));

                    const publishedGrades = gradesRes.data?.filter(g => g.isPublished === true) || [];
                    let totalCredits = 0, totalPoints = 0;
                    publishedGrades.forEach(g => {
                        if (g.totalMarks != null) {
                            let pts = 0;
                            if (g.totalMarks >= 90) pts = 10;
                            else if (g.totalMarks >= 80) pts = 9;
                            else if (g.totalMarks >= 70) pts = 8;
                            else if (g.totalMarks >= 60) pts = 7;
                            else if (g.totalMarks >= 50) pts = 6;
                            else if (g.totalMarks >= 40) pts = 5;
                            const credit = g.subject?.credits > 0 ? g.subject?.credits : 3;
                            totalCredits += credit;
                            totalPoints += credit * pts;
                        }
                    });
                    const calculatedCgpa = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : "0.00";
                    setStats({
                        currentSemester: student.currentSemester,
                        cgpa: calculatedCgpa,
                        publishedSubjects: publishedGrades.length,
                        program: student.program,
                        department: student.department?.departmentName || "—",
                        batchYear: student.batchYear,
                    });
                }
            } catch (error) {
                console.error("Error fetching dashboard data", error);
            } finally {
                setLoading(false);
            }
        };
        fetchDashboardData();
    }, []);

    if (loading) {
        return (
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <div className="h-8 bg-gray-200 rounded w-64 mb-2 animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded w-48 animate-pulse"></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <StatCardSkeleton /><StatCardSkeleton /><StatCardSkeleton />
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-800">Welcome back, {userName}! 👋</h1>
                <p className="text-gray-500 mt-1 text-sm">Here is your academic operations overview for today.</p>
            </div>

            {/* ADMIN STATS */}
            {role === "Admin" && stats && (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        <StatCard title="Total Students" value={stats.students} icon="🎓" colorClass="border-blue-500" subtitle="Enrolled across all depts" />
                        <StatCard title="Active Faculty" value={stats.teachers} icon="👨‍🏫" colorClass="border-green-500" subtitle="Teaching staff" />
                        <StatCard title="Departments" value={stats.departments} icon="🏛️" colorClass="border-purple-500" subtitle="Academic departments" />
                        <StatCard title="Total Subjects" value={stats.subjects} icon="📚" colorClass="border-amber-500" subtitle="Syllabus curriculum" />
                    </div>

                    {/* Admin Quick Actions */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <span>⚡</span> Quick Management Actions
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            <Link
                                to="/register-user"
                                className="p-4 rounded-xl border border-gray-200 hover:border-blue-500 hover:shadow-xs transition flex items-center gap-3 group"
                            >
                                <span className="text-2xl p-2 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition">➕</span>
                                <div>
                                    <p className="font-bold text-gray-800 text-sm">Register User</p>
                                    <p className="text-xs text-gray-400">Enroll new students or faculty</p>
                                </div>
                            </Link>

                            <Link
                                to="/manage-users"
                                className="p-4 rounded-xl border border-gray-200 hover:border-blue-500 hover:shadow-xs transition flex items-center gap-3 group"
                            >
                                <span className="text-2xl p-2 rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition">👥</span>
                                <div>
                                    <p className="font-bold text-gray-800 text-sm">Manage Users</p>
                                    <p className="text-xs text-gray-400">Browse student & teacher records</p>
                                </div>
                            </Link>

                            <Link
                                to="/manage-departments"
                                className="p-4 rounded-xl border border-gray-200 hover:border-blue-500 hover:shadow-xs transition flex items-center gap-3 group"
                            >
                                <span className="text-2xl p-2 rounded-lg bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition">🏛️</span>
                                <div>
                                    <p className="font-bold text-gray-800 text-sm">Manage Departments</p>
                                    <p className="text-xs text-gray-400">Configure academic faculties</p>
                                </div>
                            </Link>

                            <Link
                                to="/manage-subjects"
                                className="p-4 rounded-xl border border-gray-200 hover:border-blue-500 hover:shadow-xs transition flex items-center gap-3 group"
                            >
                                <span className="text-2xl p-2 rounded-lg bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition">📚</span>
                                <div>
                                    <p className="font-bold text-gray-800 text-sm">Manage Subjects</p>
                                    <p className="text-xs text-gray-400">Curriculum & syllabus courses</p>
                                </div>
                            </Link>

                            <Link
                                to="/allocate-subject"
                                className="p-4 rounded-xl border border-gray-200 hover:border-blue-500 hover:shadow-xs transition flex items-center gap-3 group"
                            >
                                <span className="text-2xl p-2 rounded-lg bg-teal-50 text-teal-600 group-hover:bg-teal-600 group-hover:text-white transition">🔗</span>
                                <div>
                                    <p className="font-bold text-gray-800 text-sm">Assign Subjects</p>
                                    <p className="text-xs text-gray-400">Allocate classes to faculty</p>
                                </div>
                            </Link>

                            <Link
                                to="/generate-marksheets"
                                className="p-4 rounded-xl border border-gray-200 hover:border-blue-500 hover:shadow-xs transition flex items-center gap-3 group"
                            >
                                <span className="text-2xl p-2 rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition">📄</span>
                                <div>
                                    <p className="font-bold text-gray-800 text-sm">Marksheet Engine</p>
                                    <p className="text-xs text-gray-400">Validate & publish official results</p>
                                </div>
                            </Link>
                        </div>
                    </div>
                </>
            )}

            {/* TEACHER STATS */}
            {role === "Teacher" && stats && (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <StatCard title="My Assigned Classes" value={stats.myClasses} icon="🏫" colorClass="border-blue-500" subtitle="Subjects assigned this session" />
                        <StatCard title="Campus Students" value={stats.globalStudents} icon="👥" colorClass="border-teal-500" subtitle="Total enrolled students" />
                        <StatCard title="Academic Departments" value={stats.departments} icon="🏛️" colorClass="border-indigo-500" subtitle="University faculties" />
                    </div>

                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <span>🏫</span> Teacher Quick Portal
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Link
                                to="/my-classes"
                                className="p-4 rounded-xl border border-gray-200 hover:border-blue-500 hover:shadow-xs transition flex items-center gap-3 group"
                            >
                                <span className="text-2xl p-2 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition">✏️</span>
                                <div>
                                    <p className="font-bold text-gray-800 text-sm">My Classes & Grade Entry</p>
                                    <p className="text-xs text-gray-400">Enter and review student grades</p>
                                </div>
                            </Link>
                            <Link
                                to="/profile"
                                className="p-4 rounded-xl border border-gray-200 hover:border-blue-500 hover:shadow-xs transition flex items-center gap-3 group"
                            >
                                <span className="text-2xl p-2 rounded-lg bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition">👤</span>
                                <div>
                                    <p className="font-bold text-gray-800 text-sm">Faculty Profile</p>
                                    <p className="text-xs text-gray-400">View designation & contact info</p>
                                </div>
                            </Link>
                        </div>
                    </div>
                </>
            )}

            {/* STUDENT STATS */}
            {role === "Student" && stats && (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                        <StatCard title="Current Semester" value={stats.currentSemester} icon="📅" colorClass="border-blue-500" subtitle={`${stats.program} — Batch ${stats.batchYear}`} />
                        <StatCard title="Overall CGPA" value={stats.cgpa} icon="⭐" colorClass="border-emerald-500" subtitle="Based on all published terms" />
                        <StatCard title="Subjects Graded" value={stats.publishedSubjects} icon="✅" colorClass="border-amber-500" subtitle="Published results available" />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
                        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200">
                            <p className="text-xs uppercase font-bold text-gray-400 mb-1">Academic Department</p>
                            <p className="text-base font-bold text-gray-800">{stats.department}</p>
                            <p className="text-xs text-gray-500 mt-1">{stats.program} • Semester {stats.currentSemester}</p>
                        </div>

                        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-200 flex items-center justify-between">
                            <div>
                                <p className="text-sm font-bold text-gray-800">Academic Records</p>
                                <p className="text-xs text-gray-400">View semester breakdown & marksheets</p>
                            </div>
                            <Link
                                to="/grades"
                                className="bg-blue-600 text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-blue-700 transition"
                            >
                                View My Grades →
                            </Link>
                        </div>
                    </div>
                </>
            )}

            {/* University Session Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-900 rounded-xl p-6 sm:p-8 text-white shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <span className="bg-blue-500/30 text-blue-300 text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border border-blue-400/30">
                            Academic Session 2025-2026
                        </span>
                        <h2 className="text-xl font-bold mt-2">Indian Institute of Engineering Science and Technology, Shibpur</h2>
                        <p className="text-slate-300 text-xs sm:text-sm mt-1">Official Student Information & Academic Administration Portal</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
