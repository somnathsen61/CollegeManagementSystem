import { useState } from "react";
import api from "../utils/api";
import toast from "../components/Toast";

export default function ChangePassword() {
    const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [sendingEmail, setSendingEmail] = useState(false);
    const [emailResult, setEmailResult] = useState(null);

    const role = localStorage.getItem("role");

    const handleChange = (e) => {
        if (error) setError("");
        if (successMsg) setSuccessMsg("");
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleDirectChange = async (e) => {
        e.preventDefault();
        setError("");
        setSuccessMsg("");

        if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
            setError("Please fill in all password fields.");
            return;
        }
        if (form.newPassword.length < 6) {
            setError("New password must be at least 6 characters long.");
            return;
        }
        if (form.newPassword !== form.confirmPassword) {
            setError("New password and confirm password do not match.");
            return;
        }

        setSubmitting(true);
        try {
            const res = await api.post("/api/Auth/change-password", {
                currentPassword: form.currentPassword,
                newPassword: form.newPassword,
            });
            const msg = res.data?.message || "Password updated successfully!";
            setSuccessMsg(msg);
            toast.success(msg);
            setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
        } catch (err) {
            const msg = typeof err.response?.data === "string"
                ? err.response.data
                : "Failed to update password.";
            setError(msg);
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const handleSendResetEmail = async () => {
        setSendingEmail(true);
        setEmailResult(null);
        try {
            const res = await api.post("/api/Auth/send-reset-link");
            setEmailResult({
                ok: true,
                message: res.data?.message || "Password reset link sent to your email.",
                deliveredViaSmtp: res.data?.deliveredViaSmtp,
            });
            toast.success(res.data?.message || "Password reset link sent!");
        } catch (err) {
            const msg = typeof err.response?.data === "string"
                ? err.response.data
                : "Failed to send password reset email.";
            setEmailResult({ ok: false, message: msg });
            toast.error(msg);
        } finally {
            setSendingEmail(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-gray-800">Change Password</h1>
                <p className="text-gray-500 text-sm mt-1">
                    Update your {role} account password directly or verify via your registered email.
                </p>
            </div>

            {/* Option 1: Change Password Directly */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-1">Update Password Directly</h2>
                <p className="text-xs text-gray-400 mb-5">Enter your current password to set a new one immediately.</p>

                {error && (
                    <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        ⚠️ {error}
                    </div>
                )}
                {successMsg && (
                    <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                        ✅ {successMsg}
                    </div>
                )}

                <form onSubmit={handleDirectChange} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                        <input
                            type="password"
                            name="currentPassword"
                            value={form.currentPassword}
                            onChange={handleChange}
                            required
                            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                            autoComplete="current-password"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                            <input
                                type="password"
                                name="newPassword"
                                value={form.newPassword}
                                onChange={handleChange}
                                required
                                minLength={6}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                                placeholder="Min. 6 characters"
                                autoComplete="new-password"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                            <input
                                type="password"
                                name="confirmPassword"
                                value={form.confirmPassword}
                                onChange={handleChange}
                                required
                                minLength={6}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                                placeholder="Re-enter password"
                                autoComplete="new-password"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="bg-blue-600 text-white font-bold px-6 py-2.5 rounded-lg text-sm hover:bg-blue-700 transition disabled:opacity-60"
                    >
                        {submitting ? "Updating..." : "Update Password"}
                    </button>
                </form>
            </div>

            {/* Option 2: Reset via Email Verification */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-1">Reset via Email Verification</h2>
                <p className="text-sm text-gray-500 mb-4">
                    Prefer to verify with your email first? We&apos;ll send a secure reset link (valid for 30 minutes) to your registered email address.
                </p>

                {emailResult && (
                    <div
                        className={`mb-4 rounded-lg border px-4 py-3 text-sm ${
                            emailResult.ok
                                ? emailResult.deliveredViaSmtp === false
                                    ? "border-amber-200 bg-amber-50 text-amber-800"
                                    : "border-green-200 bg-green-50 text-green-700"
                                : "border-red-200 bg-red-50 text-red-700"
                        }`}
                    >
                        {emailResult.ok ? "📧 " : "⚠️ "}
                        {emailResult.message}
                    </div>
                )}

                <button
                    type="button"
                    onClick={handleSendResetEmail}
                    disabled={sendingEmail}
                    className="bg-slate-800 text-white font-semibold px-5 py-2.5 rounded-lg text-sm hover:bg-slate-700 transition disabled:opacity-60"
                >
                    {sendingEmail ? "Sending Email..." : "✉️ Send Reset Link to My Email"}
                </button>
            </div>
        </div>
    );
}
