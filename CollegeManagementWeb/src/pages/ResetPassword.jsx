import { useState, useEffect } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import api from "../utils/api";
import toast from "../components/Toast";

export default function ResetPassword() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get("token") || "";

    const [verifying, setVerifying] = useState(true);
    const [verifiedUser, setVerifiedUser] = useState(null);
    const [tokenError, setTokenError] = useState("");

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [formError, setFormError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [done, setDone] = useState(false);

    useEffect(() => {
        document.title = "Reset Password | IIEST College Portal";

        const verify = async () => {
            if (!token) {
                setTokenError("Missing password reset token. Please use the link from your email.");
                setVerifying(false);
                return;
            }
            try {
                const res = await api.get(`/api/Auth/verify-reset-token?token=${encodeURIComponent(token)}`);
                setVerifiedUser(res.data);
            } catch (err) {
                setTokenError(
                    typeof err.response?.data === "string"
                        ? err.response.data
                        : "This password reset link is invalid or has expired."
                );
            } finally {
                setVerifying(false);
            }
        };
        verify();
    }, [token]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError("");

        if (newPassword.length < 6) {
            setFormError("Password must be at least 6 characters long.");
            return;
        }
        if (newPassword !== confirmPassword) {
            setFormError("Passwords do not match.");
            return;
        }

        setSubmitting(true);
        try {
            const res = await api.post("/api/Auth/reset-password", { token, newPassword });
            toast.success(res.data?.message || "Password updated successfully!");
            setDone(true);
            setTimeout(() => navigate("/"), 2000);
        } catch (err) {
            const msg = typeof err.response?.data === "string"
                ? err.response.data
                : "Failed to reset password. The link may have expired.";
            setFormError(msg);
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-slate-700 px-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 shadow-xl mb-4">
                        <span className="text-3xl">🔑</span>
                    </div>
                    <h1 className="text-3xl font-bold text-white">IIEST Portal</h1>
                    <p className="text-slate-400 mt-1 text-sm">Set a new password</p>
                </div>

                <div className="bg-white rounded-2xl shadow-2xl p-8">
                    {verifying ? (
                        <div className="py-8 text-center text-gray-500 animate-pulse">
                            Verifying reset link...
                        </div>
                    ) : done ? (
                        <div className="text-center space-y-4">
                            <div className="text-5xl">✅</div>
                            <h2 className="text-xl font-bold text-gray-800">Password Updated!</h2>
                            <p className="text-sm text-gray-600">
                                Your password has been updated. Redirecting you to Sign In...
                            </p>
                            <Link
                                to="/"
                                className="inline-block w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition"
                            >
                                Go to Sign In
                            </Link>
                        </div>
                    ) : tokenError ? (
                        <div className="text-center space-y-4">
                            <div className="text-5xl">⚠️</div>
                            <h2 className="text-xl font-bold text-gray-800">Invalid or Expired Link</h2>
                            <p className="text-sm text-red-600">{tokenError}</p>
                            <div className="flex flex-col gap-2 pt-2">
                                <Link
                                    to="/forgot-password"
                                    className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 transition"
                                >
                                    Request a New Link
                                </Link>
                                <Link to="/" className="text-sm text-gray-500 hover:underline">
                                    Back to Sign In
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <>
                            <h2 className="text-xl font-bold text-gray-800 mb-2">Create New Password</h2>
                            <p className="text-sm text-gray-500 mb-5">
                                Verified account:{" "}
                                <span className="font-semibold text-gray-800">{verifiedUser?.username}</span>
                                {verifiedUser?.role && (
                                    <span className="ml-1.5 text-xs bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-full">
                                        {verifiedUser.role}
                                    </span>
                                )}
                                {verifiedUser?.email && (
                                    <span className="block text-xs text-gray-400 mt-0.5">{verifiedUser.email}</span>
                                )}
                            </p>

                            {formError && (
                                <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                    ⚠️ {formError}
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                                    <input
                                        type="password"
                                        value={newPassword}
                                        onChange={(e) => { setNewPassword(e.target.value); if (formError) setFormError(""); }}
                                        required
                                        minLength={6}
                                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                                        placeholder="Minimum 6 characters"
                                        autoComplete="new-password"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                                    <input
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(e) => { setConfirmPassword(e.target.value); if (formError) setFormError(""); }}
                                        required
                                        minLength={6}
                                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                                        placeholder="Re-enter new password"
                                        autoComplete="new-password"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full rounded-lg bg-blue-600 px-4 py-3 font-bold text-white hover:bg-blue-700 transition disabled:opacity-60"
                                >
                                    {submitting ? "Updating Password..." : "Update Password"}
                                </button>
                            </form>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
