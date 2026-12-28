import { useEffect, useState } from "react";
import api from "../utils/api";
import toast from "../components/Toast";
import { generateMarksheetPDF } from "../utils/pdfGenerator";

export default function Grades() {
    const [gradesBySemester, setGradesBySemester] = useState({});
    const [semesterStats, setSemesterStats] = useState([]);
    const [overallCgpa, setOverallCgpa] = useState("0.00");
    const [studentId, setStudentId] = useState(null);
    const [downloadingSem, setDownloadingSem] = useState(null);
    const [loading, setLoading] = useState(true);

    const getLetterGrade = (totalMarks, savedGrade) => {
        if (savedGrade) return savedGrade;
        if (totalMarks == null) return "-";

        if (totalMarks >= 90) return "A+";
        if (totalMarks >= 80) return "A";
        if (totalMarks >= 70) return "B";
        if (totalMarks >= 60) return "C";
        if (totalMarks >= 50) return "D";
        if (totalMarks >= 40) return "P";
        return "F";
    };

    const getGradePoint = (letter) => {
        const points = { "A+": 10, "A": 9, "B": 8, "C": 7, "D": 6, "P": 5, "F": 0 };
        return points[letter] || 0;
    };

    const calculateSemesterStats = (grades) => {
        let totalCredits = 0;
        let totalPoints = 0;

        grades.forEach(g => {
            if (g.totalMarks != null) {
                const letter = getLetterGrade(g.totalMarks, g.gradeObtained);
                const pts = getGradePoint(letter);
                const credit = g.subject?.credits > 0 ? g.subject?.credits : 3;

                totalCredits += credit;
                totalPoints += (credit * pts);
            }
        });

        const sgpa = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : "0.00";
        return { totalCredits, totalPoints, sgpa };
    };

    useEffect(() => {
        const fetchGrades = async () => {
            try {
                const userId = localStorage.getItem("userId");

                const studentRes = await api.get(`/api/Students/user/${userId}`);
                const sId = studentRes.data.studentId || studentRes.data.studentID;
                setStudentId(sId);

                const gradesRes = await api.get(`/api/StudentGrades/student/${sId}`);

                // --- STRICT FILTERING ---
                // Only keep grades where isPublished is explicitly true
                const publishedGrades = gradesRes.data.filter(g => g.isPublished === true);

                const grouped = {};
                publishedGrades.forEach(g => {
                    const sem = g.semester;
                    if (!grouped[sem]) grouped[sem] = [];
                    grouped[sem].push(g);
                });

                const sortedGrouped = Object.keys(grouped)
                    .sort((a, b) => b - a)
                    .reduce((acc, key) => {
                        acc[key] = grouped[key];
                        return acc;
                    }, {});

                setGradesBySemester(sortedGrouped);

                // Compute semester trend statistics (F11)
                const semKeys = Object.keys(grouped).map(Number).sort((a, b) => a - b);
                let cumulativeCredits = 0;
                let cumulativePoints = 0;

                const trends = semKeys.map(sem => {
                    const stat = calculateSemesterStats(grouped[sem]);
                    cumulativeCredits += stat.totalCredits;
                    cumulativePoints += stat.totalPoints;
                    return {
                        sem,
                        sgpa: parseFloat(stat.sgpa),
                        credits: stat.totalCredits,
                    };
                });
                setSemesterStats(trends);

                const cgpa = cumulativeCredits > 0
                    ? (cumulativePoints / cumulativeCredits).toFixed(2)
                    : "0.00";
                setOverallCgpa(cgpa);
            } catch (error) {
                console.error("Error fetching grades", error);
                toast.error("Failed to load academic records.");
            } finally {
                setLoading(false);
            }
        };

        fetchGrades();
    }, []);

    // Student self-service marksheet download (F12)
    const handleDownloadPDF = async (sem) => {
        if (!studentId) return;
        setDownloadingSem(sem);
        try {
            const res = await api.get(`/api/StudentGrades/marksheet?studentId=${studentId}&sem=${sem}`);
            generateMarksheetPDF(res.data);
            toast.success(`Semester ${sem} marksheet downloaded successfully!`);
        } catch (err) {
            console.error("PDF download error:", err);
            toast.error("Failed to generate marksheet PDF. Please try again.");
        } finally {
            setDownloadingSem(null);
        }
    };

    if (loading) {
        return (
            <div className="max-w-6xl mx-auto animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-64 mb-8"></div>
                <div className="bg-white rounded-xl h-48 mb-8"></div>
                <div className="bg-white rounded-xl h-64"></div>
            </div>
        );
    }

    const publishedSemCount = Object.keys(gradesBySemester).length;

    return (
        <div className="max-w-6xl mx-auto mb-12">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">My Academic Performance</h1>
                    <p className="text-gray-500 text-sm mt-1">Review official published grades and download term marksheets.</p>
                </div>
                {publishedSemCount > 0 && (
                    <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl shadow-xs border border-gray-200 self-start sm:self-auto">
                        <span className="text-xs text-gray-500 font-medium">Cumulative CGPA:</span>
                        <span className="text-xl font-extrabold text-blue-600">{overallCgpa}</span>
                    </div>
                )}
            </div>

            {publishedSemCount === 0 ? (
                <div className="bg-white p-16 rounded-xl shadow-sm text-center border border-gray-200">
                    <div className="text-5xl mb-4">📝</div>
                    <h3 className="text-lg font-semibold text-gray-700">No Grades Published Yet</h3>
                    <p className="text-gray-500 text-sm mt-1">
                        Your semester grades will appear here once the examination office releases official results.
                    </p>
                </div>
            ) : (
                <>
                    {/* SGPA Progression & CGPA Trend Chart (F11) */}
                    {semesterStats.length > 0 && (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h2 className="text-base font-bold text-gray-800">SGPA Progression Trend</h2>
                                    <p className="text-xs text-gray-400">Semester-wise academic growth curve (Max: 10.0)</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="inline-block w-3 h-3 rounded-full bg-blue-600"></span>
                                    <span className="text-xs text-gray-500">Term SGPA</span>
                                </div>
                            </div>

                            {/* Visual Bar Chart */}
                            <div className="pt-4 pb-2">
                                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-4 items-end h-44 border-b border-gray-200 pb-2">
                                    {semesterStats.map(stat => {
                                        const heightPct = Math.min(100, Math.max(10, (stat.sgpa / 10) * 100));
                                        const isHigh = stat.sgpa >= 8.5;
                                        const isGood = stat.sgpa >= 7.0 && stat.sgpa < 8.5;
                                        const barColor = isHigh ? "bg-emerald-500 hover:bg-emerald-600" : isGood ? "bg-blue-600 hover:bg-blue-700" : "bg-amber-500 hover:bg-amber-600";

                                        return (
                                            <div key={stat.sem} className="flex flex-col items-center h-full justify-end group">
                                                <div className="text-xs font-bold text-gray-700 mb-1 group-hover:scale-110 transition-transform">
                                                    {stat.sgpa.toFixed(2)}
                                                </div>
                                                <div className="w-full max-w-[3rem] bg-gray-100 rounded-t-lg h-32 flex items-end overflow-hidden">
                                                    <div
                                                        className={`w-full rounded-t-lg transition-all duration-700 ${barColor}`}
                                                        style={{ height: `${heightPct}%` }}
                                                        title={`Sem ${stat.sem}: ${stat.sgpa} SGPA (${stat.credits} credits)`}
                                                    />
                                                </div>
                                                <span className="text-xs font-medium text-gray-500 mt-2">Sem {stat.sem}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                                <div className="flex justify-between items-center text-xs text-gray-400 mt-2 px-1">
                                    <span>Scale: 0.0 - 10.0</span>
                                    <span>Total Published Semesters: {semesterStats.length}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Semester-by-Semester Grades Breakdown */}
                    {Object.keys(gradesBySemester).map((sem) => {
                        const grades = gradesBySemester[sem];
                        const stats = calculateSemesterStats(grades);
                        const isDownloading = downloadingSem === sem;

                        return (
                            <div key={sem} className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-200 mb-8">
                                <div className="bg-slate-800 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
                                    <div>
                                        <h2 className="text-xl font-bold text-white tracking-wide">Semester {sem}</h2>
                                        <p className="text-xs text-slate-400 mt-0.5">{grades.length} graded subject(s)</p>
                                    </div>

                                    <div className="flex flex-wrap gap-4 items-center">
                                        <div className="flex gap-4 text-sm text-slate-200 items-center">
                                            <p>Total Credits: <span className="font-bold text-white text-base">{stats.totalCredits}</span></p>
                                            <p>Points Earned: <span className="font-bold text-white text-base">{stats.totalPoints}</span></p>
                                            <div className="bg-blue-600 px-3.5 py-1 rounded-lg shadow-xs flex items-center gap-2">
                                                <span className="font-semibold text-blue-100 text-xs">SGPA</span>
                                                <span className="font-bold text-white text-base">{stats.sgpa}</span>
                                            </div>
                                        </div>

                                        {/* Download Marksheet Button (F12) */}
                                        <button
                                            onClick={() => handleDownloadPDF(sem)}
                                            disabled={isDownloading}
                                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
                                        >
                                            <span>📄</span>
                                            {isDownloading ? "Generating..." : "Download Marksheet"}
                                        </button>
                                    </div>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left whitespace-nowrap">
                                        <thead className="bg-slate-50 border-b border-gray-200 text-xs uppercase text-gray-500 tracking-wider">
                                            <tr>
                                                <th className="px-6 py-3 font-semibold">Subject Code</th>
                                                <th className="px-6 py-3 font-semibold">Subject Name</th>
                                                <th className="px-6 py-3 text-center font-semibold">Credit</th>
                                                <th className="px-6 py-3 text-center font-semibold">Letter Grade</th>
                                                <th className="px-6 py-3 text-center font-semibold">Points Earned</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {grades.map((g) => {
                                                const letter = getLetterGrade(g.totalMarks, g.gradeObtained);
                                                const pts = getGradePoint(letter);
                                                const credit = g.subject?.credits > 0 ? g.subject?.credits : 3;
                                                const earned = g.totalMarks != null ? credit * pts : "-";

                                                const gradeBadgeColor =
                                                    letter === 'F' ? 'bg-red-100 text-red-700' :
                                                    letter === '-' ? 'text-gray-400 bg-gray-100' :
                                                    letter === 'A+' || letter === 'A' ? 'bg-green-100 text-green-800' :
                                                    'bg-blue-100 text-blue-800';

                                                return (
                                                    <tr key={g.gradeId || g.subjectID} className="hover:bg-blue-50/50 transition-colors">
                                                        <td className="px-6 py-4 font-mono font-medium text-slate-700">{g.subject?.subjectCode || "-"}</td>
                                                        <td className="px-6 py-4 text-gray-800 font-medium whitespace-normal">{g.subject?.subjectName || "-"}</td>
                                                        <td className="px-6 py-4 text-center text-gray-600">{credit}</td>
                                                        <td className="px-6 py-4 text-center">
                                                            <span className={`font-bold px-3 py-1 rounded-full text-xs ${gradeBadgeColor}`}>
                                                                {letter}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 text-center font-bold text-blue-700 text-sm">{earned}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        );
                    })}
                </>
            )}
        </div>
    );
}
