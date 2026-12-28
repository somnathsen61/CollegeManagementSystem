import { useEffect, useState } from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import toast from "./Toast";

export default function Layout() {
    const navigate = useNavigate();
    const location = useLocation();
    const role = localStorage.getItem("role");
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleLogout = () => {
        localStorage.clear();
        toast.success("Logged out successfully.");
        navigate("/");
    };

    const menuItems = {
        Admin: [
            { name: "Dashboard",            path: "/dashboard",            icon: "📊" },
            { name: "Register User",         path: "/register-user",        icon: "➕" },
            { name: "Manage Users",          path: "/manage-users",         icon: "👥" },
            { name: "Manage Departments",    path: "/manage-departments",    icon: "🏛️" },
            { name: "Manage Subjects",       path: "/manage-subjects",      icon: "📚" },
            { name: "Assign Subjects",       path: "/allocate-subject",     icon: "🔗" },
            { name: "Generate Marksheets",   path: "/generate-marksheets",  icon: "📄" },
            { name: "Change Password",       path: "/change-password",      icon: "🔑" },
        ],
        Teacher: [
            { name: "Dashboard",       path: "/dashboard",       icon: "📊" },
            { name: "My Classes",      path: "/my-classes",      icon: "🏫" },
            { name: "My Profile",      path: "/profile",         icon: "👤" },
            { name: "Change Password", path: "/change-password", icon: "🔑" },
        ],
        Student: [
            { name: "Dashboard",       path: "/dashboard",       icon: "📊" },
            { name: "My Profile",      path: "/profile",         icon: "👤" },
            { name: "My Grades",       path: "/grades",          icon: "📝" },
            { name: "Change Password", path: "/change-password", icon: "🔑" },
        ],
    };

    const currentMenu = menuItems[role] || [];
    const userName = localStorage.getItem("userName") || "User";
    const userInitial = userName.charAt(0).toUpperCase();
    const pageTitle = currentMenu.find(m => m.path === location.pathname)?.name || "Portal";

    // Dynamic document title (F18)
    useEffect(() => {
        document.title = `${pageTitle} | IIEST College Portal`;
        // Close mobile drawer on route navigation
        setMobileOpen(false);
    }, [location.pathname, pageTitle]);

    const avatarColor =
        role === "Admin" ? "bg-purple-600" :
        role === "Teacher" ? "bg-green-600" : "bg-blue-600";

    const sidebarContent = (
        <div className="flex flex-col h-full bg-slate-900 text-white">
            {/* Logo */}
            <div className="p-5 border-b border-slate-700/60 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-blue-600 flex items-center justify-center text-lg shadow">
                        🎓
                    </div>
                    <div>
                        <p className="font-bold text-white text-sm leading-tight">IIEST Portal</p>
                        <p className="text-slate-400 text-xs">Management System</p>
                    </div>
                </div>
                {mobileOpen && (
                    <button
                        onClick={() => setMobileOpen(false)}
                        className="md:hidden text-slate-400 hover:text-white text-lg p-1"
                    >
                        ✕
                    </button>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 mt-3 flex flex-col gap-0.5 px-3 overflow-y-auto">
                {currentMenu.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                        <Link
                            key={item.name}
                            to={item.path}
                            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                                isActive
                                    ? "bg-blue-600 text-white shadow-md"
                                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                            }`}
                        >
                            <span className="text-base w-5 text-center">{item.icon}</span>
                            {item.name}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer: user info + logout */}
            <div className="p-3 border-t border-slate-700/60">
                <div className="flex items-center gap-3 px-2 py-2 mb-2">
                    <div className={`h-8 w-8 rounded-full ${avatarColor} text-white flex items-center justify-center font-bold text-sm shadow flex-shrink-0`}>
                        {userInitial}
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{userName}</p>
                        <p className="text-xs text-slate-400">{role}</p>
                    </div>
                </div>
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 justify-center rounded-lg border border-red-500/40 py-2 text-sm text-red-400 transition hover:bg-red-500 hover:text-white hover:border-red-500"
                >
                    <span>🚪</span> Logout
                </button>
            </div>
        </div>
    );

    return (
        <div className="flex h-screen bg-gray-100 overflow-hidden">
            {/* DESKTOP SIDEBAR */}
            <aside className="hidden md:flex w-64 shadow-xl flex-col flex-shrink-0">
                {sidebarContent}
            </aside>

            {/* MOBILE DRAWER OVERLAY (F17) */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 flex md:hidden">
                    <div
                        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                        onClick={() => setMobileOpen(false)}
                    />
                    <div className="relative w-64 max-w-xs shadow-2xl z-10">
                        {sidebarContent}
                    </div>
                </div>
            )}

            {/* MAIN CONTENT */}
            <div className="flex flex-1 flex-col overflow-hidden">
                {/* Top header */}
                <header className="flex h-14 items-center justify-between bg-white px-4 md:px-6 shadow-sm border-b border-gray-200 flex-shrink-0">
                    <div className="flex items-center gap-3">
                        {/* Hamburger Button for Mobile */}
                        <button
                            onClick={() => setMobileOpen(true)}
                            className="md:hidden p-1.5 rounded-lg text-slate-600 hover:bg-gray-100 focus:outline-none"
                            aria-label="Toggle navigation"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                        <h2 className="text-base font-bold text-slate-700">{pageTitle}</h2>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full text-white ${avatarColor}`}>
                            {role}
                        </span>
                        <span className="text-sm text-gray-600 hidden sm:inline">{userName}</span>
                    </div>
                </header>

                {/* Page content */}
                <main className="flex-1 overflow-auto p-4 sm:p-6 bg-gray-50">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
