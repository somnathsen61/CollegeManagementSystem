import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import toast from "../components/Toast";

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [infoMsg, setInfoMsg] = useState("");
    const [smtpFallbackNote, setSmtpFallbackNote] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        document.title = "Forgot Password | IIEST College Portal";
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!email.trim()) {
            setError("Please enter your registered email address.");
            return;
        }

        setLoading(true);
        try {
            const res = await api.post("/api/Auth/forgot-password", { email: email.trim() });
            setInfoMsg(res.data?.message || "If an account with that email exists, a password reset link has been sent.");
            setSmtpFallbackNote(res.data?.deliveredViaSmtp === false);
            setSubmitted(true);
            toast.success("Password reset request processed.");
        } catch (err) {
            const msg = typeof err.response?.data === "string"
                ? err.response.data
                : "Failed to process request. Please try again.";
            setError(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-slate-700 px-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 shadow-xl mb-4">
                        <span className="text-3xl">🔐</span>
                    </div>
                    <h1 className="text-3xl font-bold text-white">IIEST Portal</h1>
                    <p className="text-slate-400 mt-1 text-sm">Reset your account password</p>
                </div>

                <div className="bg-white rounded-2xl shadow-2xl p-8">
                    {submitted ? (
                        <div className="text-center space-y-4">
                            <div className="text-5xl">📧</div>
                            <h2 className="text-xl font-bold text-gray-800">Check Your Email</h2>
                            <p className="text-sm text-gray-600 leading-relaxed">{infoMsg}</p>
                            {smtpFallbackNote && (
                                <p className="text-xs bg-amber-50 text-amber-800 border border-amber-200 rounded-lg p-3">
                                    SMTP is not configured yet — the verification reset link has been logged to the backend API console.
                                </p>
                            )}
                            <p className="text-xs text-gray-400">
                                The verification link expires in 30 minutes.
                            </p>
                            <div className="pt-2 flex flex-col gap-2">
                                <Link
                                    to="/"
                                    className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition"
                                >
                                    Back to Sign In
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => { setSubmitted(false); setEmail(""); setSmtpFallbackNote(false); }}
                                    className="text-xs text-gray-500 hover:text-blue-600"
                                >
                                    Try a different email
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <h2 className="text-xl font-bold text-gray-800 mb-2">Forgot Password?</h2>
                            <p className="text-sm text-gray-500 mb-6">
                                Enter the email address linked to your Admin, Teacher, or Student account. We&apos;ll send you a verification link to set a new password.
                            </p>

                            {error && (
                                <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                    ⚠️ {error}
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Registered Email Address</label>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => { setEmail(e.target.value); if (error) setError(""); }}
                                        required
                                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 transition"
                                        placeholder="name@example.com"
                                        autoComplete="email"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white hover:bg-blue-700 transition disabled:opacity-60"
                                >
                                    {loading ? "Sending Link..." : "Send Reset Link"}
                                </button>
                            </form>

                            <div className="mt-6 text-center">
                                <Link to="/" className="text-sm font-medium text-blue-600 hover:underline">
                                    ← Back to Sign In
                                </Link>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
