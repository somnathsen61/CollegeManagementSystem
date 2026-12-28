import axios from "axios";

export const API_BASE = import.meta.env.VITE_API_BASE || "https://localhost:7028";

// Axios instance with JWT auto-attach
const api = axios.create({
    baseURL: API_BASE,
});

// Request interceptor: attach Bearer token
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Response interceptor: handle 401 auto-logout (skip on login / auth pages so errors display properly)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const requestUrl = (error.config?.url || "").toLowerCase();
        const isAuthRequest =
            requestUrl.includes("/api/auth/login") ||
            requestUrl.includes("/api/auth/forgot-password") ||
            requestUrl.includes("/api/auth/verify-reset-token") ||
            requestUrl.includes("/api/auth/reset-password");
        const isPublicPage = ["/", "/forgot-password", "/reset-password"].includes(window.location.pathname);

        if (error.response?.status === 401 && !isAuthRequest && !isPublicPage) {
            localStorage.clear();
            window.location.href = "/";
        }
        return Promise.reject(error);
    }
);

export default api;
