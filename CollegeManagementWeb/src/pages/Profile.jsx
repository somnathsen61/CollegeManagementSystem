import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";

function InfoRow({ label, value }) {
    return (
        <>
            <span className="text-gray-500 text-sm">{label}</span>
            <span className="font-medium text-gray-800 text-sm">{value || "—"}</span>
        </>
    );
}

export default function Profile() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const role = localStorage.getItem("role");

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const userId = localStorage.getItem("userId");
                if (role === "Student") {
                    const response = await api.get(`/api/Students/user/${userId}`);
                    setProfile({ ...response.data, _type: "student" });
                } else if (role === "Teacher") {
                    const response = await api.get(`/api/Teachers/user/${userId}`);
                    setProfile({ ...response.data, _type: "teacher" });
                }
            } catch (error) {
                console.error("Error fetching profile", error);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    if (loading) return (
        <div className="max-w-4xl mx-auto animate-pulse">
            <div className="bg-gray-200 h-40 rounded-xl mb-4"></div>
            <div className="bg-white p-8 rounded-xl h-48"></div>
        </div>
    );

    if (!profile) return (
        <div className="max-w-4xl mx-auto bg-white rounded-xl p-16 text-center shadow-sm">
            <div className="text-5xl mb-4">😕</div>
            <p className="text-gray-500 font-medium">Profile not found.</p>
        </div>
    );

    const initials = `${profile.firstName?.[0] || ""}${profile.lastName?.[0] || ""}`.toUpperCase();
    const fullName = `${profile.firstName} ${profile.lastName}`;

    return (
        <div className="max-w-4xl mx-auto">
            <div className="bg-gradient-to-r from-slate-800 to-slate-700 p-8 rounded-xl text-white flex items-center gap-6 mb-6 shadow-md">
                <div className="h-20 w-20 rounded-full bg-blue-500 flex items-center justify-center text-2xl font-bold border-4 border-white/30 shadow-lg flex-shrink-0">
                    {initials}
                </div>
                <div>
                    <h1 className="text-2xl font-bold">{fullName}</h1>
                    <p className="text-slate-300 text-sm mt-0.5">
                        {profile._type === "student" ? `${profile.program} Student` : profile.designation || "Faculty"}
                    </p>
                    <span className="inline-block mt-2 bg-green-500/20 text-green-300 text-xs font-bold px-3 py-1 rounded-full border border-green-500/30">
                        ● Active
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="text-base font-bold text-gray-700 border-b pb-3 mb-4">
                        {profile._type === "student" ? "Academic Information" : "Employment Information"}
                    </h3>
                    <div className="grid grid-cols-2 gap-y-4">
                        {profile._type === "student" ? (
                            <>
                                <InfoRow label="Enrollment No" value={profile.enrollmentNo} />
                                <InfoRow label="Department" value={profile.department?.departmentName} />
                                <InfoRow label="Program" value={profile.program} />
                                <InfoRow label="Current Semester" value={`Semester ${profile.currentSemester}`} />
                                <InfoRow label="Batch Year" value={profile.batchYear} />
                            </>
                        ) : (
                            <>
                                <InfoRow label="Employee ID" value={profile.employeeId || profile.employeeID} />
                                <InfoRow label="Department" value={profile.department?.departmentName} />
                                <InfoRow label="Designation" value={profile.designation} />
                            </>
                        )}
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="text-base font-bold text-gray-700 border-b pb-3 mb-4">Contact Information</h3>
                    <div className="grid grid-cols-2 gap-y-4">
                        <InfoRow label="Phone" value={profile.phone} />
                        <InfoRow label="Status" value="Active" />
                    </div>
                    <div className="mt-6 pt-4 border-t border-gray-100">
                        <Link
                            to="/change-password"
                            className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 transition"
                        >
                            🔑 Change / Reset Password
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
