import { createContext, useContext, useState, useCallback } from "react";

// ─── Auth Context ─────────────────────────────────────────────────────────
// Manages logged-in user state globally so any component can access it
// without prop drilling.

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    // Initialize from localStorage so state survives page refresh
    const [user, setUser] = useState(() => {
        try {
            const stored = localStorage.getItem("user");
            return stored ? JSON.parse(stored) : null;
        } catch {
            return null;
        }
    });

    const [token, setToken] = useState(() => localStorage.getItem("token") || null);

    // Call after login/register — persists to localStorage
    const login = useCallback((userData, tokenValue) => {
        setUser(userData);
        setToken(tokenValue);
        localStorage.setItem("user", JSON.stringify(userData));
        localStorage.setItem("token", tokenValue);
    }, []);

    // Clear everything on logout
    const logout = useCallback(() => {
        setUser(null);
        setToken(null);
        localStorage.removeItem("user");
        localStorage.removeItem("token");
    }, []);

    // Update avatar in context after upload
    const updateAvatar = useCallback((avatarUrl) => {
        setUser((prev) => {
            const updated = { ...prev, avatar: avatarUrl };
            localStorage.setItem("user", JSON.stringify(updated));
            return updated;
        });
    }, []);

    return (
        <AuthContext.Provider value={{ user, token, login, logout, updateAvatar }}>
            {children}
        </AuthContext.Provider>
    );
}

// Custom hook — cleaner than useContext(AuthContext) everywhere
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
    return ctx;
}
