import { useEffect, useState } from "react";
import api from "../utils/api";
import toast from "../components/Toast";

const EMPTY_FORM = { departmentCode: "", departmentName: "" };

export default function ManageDepartments() {
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    const fetchDepartments = async () => {
        try {
            const res = await api.get("/api/Departments");
            const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
            setDepartments(data);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load departments.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDepartments();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleEdit = (dept) => {
        const dId = dept.departmentId || dept.departmentID;
        setEditingId(dId);
        setForm({
            departmentCode: dept.departmentCode || "",
            departmentName: dept.departmentName || "",
        });
        setShowForm(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingId(null);
        setForm(EMPTY_FORM);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const code = form.departmentCode.trim().toUpperCase();
        const name = form.departmentName.trim();

        if (!code || !name) {
            toast.error("Please provide both Department Code and Name.");
            return;
        }

        setSubmitting(true);
        try {
            if (editingId) {
                await api.put(`/api/Departments/${editingId}`, {
                    departmentId: editingId,
                    departmentCode: code,
                    departmentName: name,
                });
                toast.success("Department updated successfully!");
            } else {
                await api.post("/api/Departments", {
                    departmentCode: code,
                    departmentName: name,
                });
                toast.success("Department added successfully!");
            }
            handleCancel();
            fetchDepartments();
        } catch (err) {
            const errMsg = err.response?.data?.message || err.response?.data || "Failed to save department.";
            toast.error(typeof errMsg === "string" ? errMsg : JSON.stringify(errMsg));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Delete department "${name}"? This action cannot be undone.`)) return;
        try {
            await api.delete(`/api/Departments/${id}`);
            toast.success(`Department "${name}" deleted successfully.`);
            fetchDepartments();
        } catch (err) {
            const errMsg = err.response?.data?.message || err.response?.data || "Failed to delete department.";
            toast.error(typeof errMsg === "string" ? errMsg : "Cannot delete department with active students/faculty/subjects.");
        }
    };

    const filtered = departments.filter(d => {
        const q = searchTerm.toLowerCase();
        return (
            d.departmentCode?.toLowerCase().includes(q) ||
            d.departmentName?.toLowerCase().includes(q)
        );
    });

    return (
        <div className="max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">Manage Departments</h1>
                    <p className="text-gray-500 text-sm mt-1">Configure academic departments and faculties across campus.</p>
                </div>
                {!showForm && (
                    <button
                        onClick={() => { setShowForm(true); setEditingId(null); setForm(EMPTY_FORM); }}
                        className="bg-blue-600 text-white font-bold px-5 py-2.5 rounded-lg hover:bg-blue-700 transition shadow-sm self-start sm:self-auto"
                    >
                        + Add Department
                    </button>
                )}
            </div>

            {/* Add / Edit Form Modal/Card */}
            {showForm && (
                <div className="bg-white p-6 rounded-xl shadow-sm border border-blue-200 mb-8 transition-all">
                    <h2 className="text-lg font-bold text-gray-800 mb-4">
                        {editingId ? "Edit Department" : "Add New Department"}
                    </h2>
                    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">
                                Department Code <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                name="departmentCode"
                                value={form.departmentCode}
                                onChange={handleChange}
                                placeholder="e.g. CST, MECH, EE"
                                required
                                maxLength={10}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 uppercase font-mono outline-none"
                            />
                            <p className="text-xs text-gray-400 mt-1">Short unique code (max 10 chars).</p>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">
                                Department Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                name="departmentName"
                                value={form.departmentName}
                                onChange={handleChange}
                                placeholder="e.g. Computer Science & Technology"
                                required
                                maxLength={100}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                            <p className="text-xs text-gray-400 mt-1">Full academic department name.</p>
                        </div>

                        <div className="md:col-span-2 flex gap-3 justify-end mt-2">
                            <button
                                type="button"
                                onClick={handleCancel}
                                className="px-5 py-2 rounded-lg border border-gray-300 text-gray-600 font-medium hover:bg-gray-50 transition"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="px-5 py-2 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700 transition disabled:opacity-60"
                            >
                                {submitting ? "Saving..." : (editingId ? "Update Department" : "Create Department")}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Search Filter */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6 flex items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                    <input
                        type="text"
                        placeholder="Search by code or department name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <span className="absolute left-3 top-2.5 text-gray-400 text-sm">🔍</span>
                </div>
                {searchTerm && (
                    <button
                        onClick={() => setSearchTerm("")}
                        className="text-xs text-gray-400 hover:text-red-500 transition"
                    >
                        ✕ Clear Filter
                    </button>
                )}
            </div>

            {/* Departments Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {loading ? (
                    <div className="p-12 text-center text-gray-400 animate-pulse">Loading departments...</div>
                ) : filtered.length === 0 ? (
                    <div className="p-16 text-center">
                        <div className="text-5xl mb-3">🏛️</div>
                        <p className="text-gray-500 font-medium">
                            {searchTerm ? "No departments match your search." : "No departments added yet."}
                        </p>
                    </div>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-gray-200 text-xs uppercase text-gray-500 tracking-wider">
                            <tr>
                                <th className="px-6 py-3 font-semibold">Code</th>
                                <th className="px-6 py-3 font-semibold">Department Name</th>
                                <th className="px-6 py-3 text-center font-semibold">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filtered.map((d) => {
                                const dId = d.departmentId || d.departmentID;
                                return (
                                    <tr key={dId} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 font-mono font-bold text-blue-700">
                                            <span className="bg-blue-50 border border-blue-200 px-2 py-0.5 rounded text-xs">
                                                {d.departmentCode}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-gray-800 font-medium">
                                            {d.departmentName}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <div className="flex gap-2 justify-center">
                                                <button
                                                    onClick={() => handleEdit(d)}
                                                    className="px-3 py-1 text-xs font-semibold rounded bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(dId, d.departmentName)}
                                                    className="px-3 py-1 text-xs font-semibold rounded bg-red-50 text-red-600 hover:bg-red-100 transition"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            <p className="text-xs text-gray-400 mt-3 text-right">
                Showing {filtered.length} of {departments.length} department(s)
            </p>
        </div>
    );
}

