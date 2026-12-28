import { useEffect, useState } from "react";
import api from "../utils/api";
import toast from "../components/Toast";

const EMPTY_FORM = { subjectName: "", subjectCode: "", departmentId: "", semester: 1, credits: 3, subjectLevel: "UG" };

export default function ManageSubjects() {
    const [subjects, setSubjects] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);

    const fetchAll = async () => {
        try {
            const [sRes, dRes] = await Promise.all([
                api.get("/api/Subjects"),
                api.get("/api/Departments"),
            ]);
            setSubjects(Array.isArray(sRes.data) ? sRes.data : sRes.data.data || []);
            setDepartments(Array.isArray(dRes.data) ? dRes.data : dRes.data.data || []);
        } catch (err) {
            toast.error("Failed to load subjects.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchAll(); }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        const numFields = ["departmentId", "semester", "credits"];
        setForm({ ...form, [name]: numFields.includes(name) ? parseInt(value) : value });
    };

    const handleEdit = (subject) => {
        const sId = subject.subjectId || subject.subjectID;
        setEditingId(sId);
        setForm({
            subjectName: subject.subjectName,
            subjectCode: subject.subjectCode,
            departmentId: subject.departmentId || subject.departmentID,
            semester: subject.semester,
            credits: subject.credits,
            subjectLevel: subject.subjectLevel || "UG",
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
        if (!form.subjectName.trim() || !form.subjectCode.trim() || !form.departmentId) {
            toast.error("Please fill all required fields.");
            return;
        }
        setSubmitting(true);
        try {
            if (editingId) {
                await api.put(`/api/Subjects/${editingId}`, { ...form, subjectId: editingId });
                toast.success("Subject updated successfully!");
            } else {
                await api.post("/api/Subjects", form);
                toast.success("Subject added successfully!");
            }
            handleCancel();
            fetchAll();
        } catch (err) {
            toast.error(err.response?.data || "Failed to save subject.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Delete subject "${name}"? This cannot be undone.`)) return;
        try {
            await api.delete(`/api/Subjects/${id}`);
            toast.success(`Subject "${name}" deleted.`);
            fetchAll();
        } catch (err) {
            toast.error("Failed to delete. The subject may have linked grades.");
        }
    };

    const getDeptName = (deptId) => {
        const d = departments.find(d => (d.departmentId || d.departmentID) === deptId);
        return d ? d.departmentCode : "—";
    };

    const checkIsLab = (code) => {
        if (!code) return false;
        const digits = code.match(/\d/g);
        return digits && digits.length >= 3 && parseInt(digits[2], 10) >= 7;
    };

    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">Manage Subjects</h1>
                    <p className="text-gray-500 text-sm mt-1">Add, edit, or remove subjects from the syllabus.</p>
                </div>
                {!showForm && (
                    <button
                        onClick={() => { setShowForm(true); setEditingId(null); setForm(EMPTY_FORM); }}
                        className="bg-blue-600 text-white font-bold px-5 py-2.5 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                    >
                        + Add Subject
                    </button>
                )}
            </div>

            {showForm && (
                <div className="bg-white p-6 rounded-xl shadow-sm border border-blue-200 mb-8">
                    <h2 className="text-lg font-bold text-gray-800 mb-5">{editingId ? "Edit Subject" : "Add New Subject"}</h2>
                    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Subject Name *</label>
                            <input type="text" name="subjectName" value={form.subjectName} onChange={handleChange} required
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Subject Code *</label>
                            <input type="text" name="subjectCode" value={form.subjectCode} onChange={handleChange} required
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-mono uppercase"
                                placeholder="e.g. CS3101" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Department *</label>
                            <select name="departmentId" value={form.departmentId} onChange={handleChange} required
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                                <option value="">-- Select Dept --</option>
                                {departments.map(d => (
                                    <option key={d.departmentId || d.departmentID} value={d.departmentId || d.departmentID}>
                                        {d.departmentName} ({d.departmentCode})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                            <select name="semester" value={form.semester} onChange={handleChange}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Credits</label>
                            <input type="number" name="credits" value={form.credits} onChange={handleChange} min={1} max={6}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Level</label>
                            <select name="subjectLevel" value={form.subjectLevel} onChange={handleChange}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                                <option value="UG">UG (Undergraduate)</option>
                                <option value="PG">PG (Postgraduate)</option>
                            </select>
                        </div>
                        <div className="md:col-span-3 flex gap-3 justify-end mt-2">
                            <button type="button" onClick={handleCancel}
                                className="px-5 py-2 rounded-lg border border-gray-300 text-gray-600 font-medium hover:bg-gray-50 transition">
                                Cancel
                            </button>
                            <button type="submit" disabled={submitting}
                                className="px-5 py-2 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700 transition disabled:opacity-60">
                                {submitting ? "Saving..." : (editingId ? "Update Subject" : "Add Subject")}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center text-gray-400 animate-pulse">Loading subjects...</div>
                ) : subjects.length === 0 ? (
                    <div className="p-16 text-center">
                        <div className="text-5xl mb-3">📚</div>
                        <p className="text-gray-500">No subjects added yet.</p>
                    </div>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-gray-200 text-xs uppercase text-gray-500 tracking-wider">
                            <tr>
                                <th className="px-5 py-3">Code</th>
                                <th className="px-5 py-3">Subject Name</th>
                                <th className="px-5 py-3">Department</th>
                                <th className="px-5 py-3 text-center">Sem</th>
                                <th className="px-5 py-3 text-center">Credits</th>
                                <th className="px-5 py-3 text-center">Type</th>
                                <th className="px-5 py-3 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {subjects.sort((a,b) => a.semester - b.semester || a.subjectCode?.localeCompare(b.subjectCode)).map(s => {
                                const sId = s.subjectId || s.subjectID;
                                const isLab = checkIsLab(s.subjectCode);
                                return (
                                    <tr key={sId} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-5 py-3 font-mono text-gray-700 font-medium">{s.subjectCode}</td>
                                        <td className="px-5 py-3 text-gray-800 font-medium">{s.subjectName}</td>
                                        <td className="px-5 py-3 text-gray-500">{getDeptName(s.departmentId || s.departmentID)}</td>
                                        <td className="px-5 py-3 text-center text-gray-600">{s.semester}</td>
                                        <td className="px-5 py-3 text-center text-gray-600">{s.credits}</td>
                                        <td className="px-5 py-3 text-center">
                                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${isLab ? "bg-orange-100 text-orange-700" : "bg-blue-100 text-blue-700"}`}>
                                                {isLab ? "Lab" : "Theory"}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <div className="flex gap-2 justify-center">
                                                <button onClick={() => handleEdit(s)}
                                                    className="px-3 py-1 text-xs font-semibold rounded bg-slate-100 text-slate-700 hover:bg-slate-200 transition">
                                                    Edit
                                                </button>
                                                <button onClick={() => handleDelete(sId, s.subjectName)}
                                                    className="px-3 py-1 text-xs font-semibold rounded bg-red-50 text-red-600 hover:bg-red-100 transition">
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

            <p className="text-xs text-gray-400 mt-3 text-right">{subjects.length} subjects total</p>
        </div>
    );
}
