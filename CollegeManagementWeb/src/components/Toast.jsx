/**
 * Lightweight self-contained toast notification system.
 * Drop-in replacement for react-hot-toast — no npm install needed.
 * Usage:
 *   import toast from "../components/Toast";
 *   toast.success("Done!"), toast.error("Oops"), toast.info("Note")
 */
import { useState, useEffect, useCallback } from "react";
import { createRoot } from "react-dom/client";

let _addToast = null;

function ToastItem({ id, message, type, onRemove }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        // slide-in
        requestAnimationFrame(() => setVisible(true));
        const timer = setTimeout(() => {
            setVisible(false);
            setTimeout(() => onRemove(id), 300);
        }, 3200);
        return () => clearTimeout(timer);
    }, [id, onRemove]);

    const icons = { success: "✅", error: "❌", info: "ℹ️", warning: "⚠️" };
    const colors = {
        success: "bg-white border-green-500 text-green-800",
        error:   "bg-white border-red-500 text-red-800",
        info:    "bg-white border-blue-500 text-blue-800",
        warning: "bg-white border-amber-500 text-amber-800",
    };

    return (
        <div
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border-l-4 shadow-lg text-sm font-medium max-w-sm w-full transition-all duration-300 ${colors[type] || colors.info} ${visible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"}`}
            style={{ transform: visible ? "translateX(0)" : "translateX(2rem)", opacity: visible ? 1 : 0 }}
        >
            <span className="text-base flex-shrink-0">{icons[type] || icons.info}</span>
            <span className="flex-1 leading-snug">{message}</span>
            <button
                onClick={() => { setVisible(false); setTimeout(() => onRemove(id), 300); }}
                className="text-gray-400 hover:text-gray-600 flex-shrink-0 ml-1 text-lg leading-none"
            >×</button>
        </div>
    );
}

function ToastContainer() {
    const [toasts, setToasts] = useState([]);

    const addToast = useCallback((message, type) => {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev.slice(-4), { id, message, type }]);
    }, []);

    const removeToast = useCallback((id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    useEffect(() => {
        _addToast = addToast;
        return () => { _addToast = null; };
    }, [addToast]);

    return (
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
            {toasts.map(t => (
                <div key={t.id} className="pointer-events-auto">
                    <ToastItem {...t} onRemove={removeToast} />
                </div>
            ))}
        </div>
    );
}

// Mount the container once into the DOM
let _mounted = false;
function ensureMounted() {
    if (_mounted) return;
    _mounted = true;
    const el = document.createElement("div");
    el.id = "toast-root";
    document.body.appendChild(el);
    createRoot(el).render(<ToastContainer />);
}

const toast = {
    success: (msg) => { ensureMounted(); _addToast?.(msg, "success"); },
    error:   (msg) => { ensureMounted(); _addToast?.(msg, "error"); },
    info:    (msg) => { ensureMounted(); _addToast?.(msg, "info"); },
    warning: (msg) => { ensureMounted(); _addToast?.(msg, "warning"); },
};

export default toast;

// Toaster stub so App.jsx's <Toaster /> import doesn't crash
export function Toaster() { return null; }

