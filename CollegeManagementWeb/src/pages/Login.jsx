import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../utils/api";
import toast from "../components/Toast";

export default function Login() {
    const [formData, setFormData] = useState({ username: "", password: "" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        if (error) setError("");
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!formData.username.trim() || !formData.password.trim()) {
            const msg = "Please enter both username and password.";
            setError(msg);
            toast.error(msg);
            return;
        }
        setLoading(true);

        try {
            const resLogin = await api.post("/api/Auth/login", formData);
            const { token, role, userId } = resLogin.data;

            localStorage.setItem("token", token);
            localStorage.setItem("role", role);
            localStorage.setItem("userId", userId);

            let userName = "User";
            if (role === "Student") {
                const resStudent = await api.get(`/api/Students/user/${userId}`);
                userName = resStudent.data.firstName;
            } else if (role === "Teacher") {
                const resTeacher = await api.get(`/api/Teachers/user/${userId}`);
                userName = resTeacher.data.firstName;
            } else if (role === "Admin") {
                userName = "Administrator";
            }

            localStorage.setItem("userName", userName);
            toast.success(`Welcome back, ${userName}!`);
            navigate("/dashboard");
        } catch (err) {
            console.error("Login Error:", err);
            let message = "Login failed. Please try again.";
            if (err.response?.status === 404) {
                message = "Profile not found. Contact Admin.";
            } else if (err.response?.status === 401) {
                message = typeof err.response?.data === "string" && err.response.data.trim()
                    ? err.response.data
                    : "Invalid username or password.";
            } else if (typeof err.response?.data === "string" && err.response.data.trim()) {
                message = err.response.data;
            }
            setError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-slate-700 px-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 shadow-xl mb-4">
                        <span className="text-3xl">&#127891;</span>
                    </div>
                    <h1 className="text-3xl font-bold text-white">IIEST Portal</h1>
                    <p className="text-slate-400 mt-1 text-sm">College Management System</p>
                </div>

                <div className="bg-white rounded-2xl shadow-2xl p-8">
                    <h2 className="text-xl font-bold text-gray-800 mb-6">Sign in to your account</h2>

                    {error && (
                        <div
                            role="alert"
                            className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                        >
                            <span className="flex-shrink-0">⚠️</span>
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Username / ID</label>
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                required
                                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 transition"
                                placeholder="e.g. 2020CSB035"
                                autoComplete="username"
                            />
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <label className="block text-sm font-medium text-gray-700">Password</label>
                                <Link
                                    to="/forgot-password"
                                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                                >
                                    Forgot password?
                                </Link>
                            </div>
                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                required
                                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 transition"
                                placeholder="••••••••"
                                autoComplete="current-password"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition disabled:opacity-60 disabled:cursor-not-allowed mt-2"
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                                    </svg>
                                    Signing in...
                                </span>
                            ) : "Sign In"}
                        </button>
                    </form>

                    <p className="text-center text-xs text-gray-400 mt-6">
                        Indian Institute of Engineering Science and Technology, Shibpur
                    </p>
                </div>
            </div>
        </div>
    );
}
