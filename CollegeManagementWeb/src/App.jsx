import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "./components/Toast";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Profile from "./pages/Profile";
import Grades from "./pages/Grades";
import MyClasses from "./pages/MyClasses";
import GradeEntry from "./pages/GradeEntry";
import AllocateSubject from "./pages/AllocateSubject";
import GenerateMarksheets from "./pages/GenerateMarksheets";
import RegisterUser from "./pages/RegisterUser";
import ManageSubjects from "./pages/ManageSubjects";
import ManageUsers from "./pages/ManageUsers";
import ManageDepartments from "./pages/ManageDepartments";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ChangePassword from "./pages/ChangePassword";

function App() {
    return (
        <BrowserRouter>
            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 3000,
                    style: { borderRadius: "8px", fontSize: "14px" },
                    success: { iconTheme: { primary: "#3b82f6", secondary: "white" } },
                }}
            />
            <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Login />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                {/* Protected Routes — require login */}
                <Route element={<ProtectedRoute />}>
                    <Route element={<Layout />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/profile" element={<Profile />} />
                        <Route path="/change-password" element={<ChangePassword />} />
                        <Route path="/grades" element={<Grades />} />
                        <Route path="/my-classes" element={<MyClasses />} />
                        <Route path="/grade-entry/:allocationId" element={<GradeEntry />} />

                        {/* Admin-only routes */}
                        <Route element={<ProtectedRoute allowedRoles={["Admin"]} />}>
                            <Route path="/register-user" element={<RegisterUser />} />
                            <Route path="/allocate-subject" element={<AllocateSubject />} />
                            <Route path="/generate-marksheets" element={<GenerateMarksheets />} />
                            <Route path="/manage-subjects" element={<ManageSubjects />} />
                            <Route path="/manage-departments" element={<ManageDepartments />} />
                            <Route path="/manage-users" element={<ManageUsers />} />
                        </Route>
                    </Route>
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
