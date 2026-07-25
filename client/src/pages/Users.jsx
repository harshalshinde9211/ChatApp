import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Avatar initials fallback
function Avatar({ user, size = "md" }) {
    const sizes = { sm: "w-8 h-8 text-xs", md: "w-11 h-11 text-sm", lg: "w-14 h-14 text-base" };
    const initials = user.name?.charAt(0).toUpperCase() || "?";

    if (user.avatar) {
        return (
            <img
                src={user.avatar}
                alt={user.name}
                className={`${sizes[size]} rounded-full object-cover flex-shrink-0`}
            />
        );
    }
    return (
        <div className={`${sizes[size]} rounded-full bg-emerald-500/20 text-emerald-300 font-bold flex items-center justify-center flex-shrink-0`}>
            {initials}
        </div>
    );
}

function Users() {
    const navigate = useNavigate();
    const { user, token, logout, updateAvatar } = useAuth();
    const { onlineUsers } = useSocket();

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const res = await axios.get(`${API_URL}/api/users`, {
                    headers: { Authorization: token },
                });
                setUsers(res.data.users);
            } catch {
                logout();
            } finally {
                setLoading(false);
            }
        };
        fetchUsers();
    }, [token, logout]);

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const handleAvatarUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("avatar", file);
        setUploading(true);

        try {
            const res = await axios.post(`${API_URL}/api/auth/upload-avatar`, formData, {
                headers: {
                    Authorization: token,
                    "Content-Type": "multipart/form-data",
                },
            });
            updateAvatar(res.data.avatar);
        } catch (err) {
            console.error("Avatar upload failed", err.message);
        } finally {
            setUploading(false);
        }
    };

    const filteredUsers = users.filter((u) =>
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="min-h-screen flex flex-col">
            <header className="app-card app-header">
                <div className="flex items-center gap-3">
                    <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                        <Avatar user={user} size="md" />
                        <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                            {uploading ? (
                                <svg className="w-4 h-4 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                </svg>
                            ) : (
                                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            )}
                        </div>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleAvatarUpload}
                        />
                    </div>
                    <div>
                        <p className="font-semibold text-slate-100 text-sm">{user?.name}</p>
                        <p className="text-xs text-emerald-400 font-medium">● Online</p>
                    </div>
                </div>

                <div className="glass-pill hidden sm:flex">
                    <span>💬</span>
                    <span>ChatApp</span>
                </div>

                <button
                    onClick={handleLogout}
                    className="px-4 py-1.5 bg-rose-500/90 hover:bg-rose-500 text-white text-sm font-semibold rounded-full transition"
                >
                    Logout
                </button>
            </header>

            <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6">
                <div className="relative mb-4">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                        type="text"
                        placeholder="Search users..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="app-input pl-9 pr-4 py-3 shadow-sm"
                    />
                </div>

                <div className="app-card user-list-card">
                    <div className="px-5 py-3 border-b border-slate-700/60">
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                            {filteredUsers.length} User{filteredUsers.length !== 1 ? "s" : ""}
                        </p>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-16">
                            <svg className="w-6 h-6 text-emerald-400 animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                            </svg>
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <div className="text-center py-16 text-slate-400 text-sm">
                            {search ? "No users found" : "No other users registered yet"}
                        </div>
                    ) : (
                        <ul className="divide-y divide-slate-700/50">
                            {filteredUsers.map((u) => {
                                const isOnline = onlineUsers.includes(u._id);
                                return (
                                    <li
                                        key={u._id}
                                        onClick={() => navigate(`/chat/${u._id}`)}
                                        className="user-item flex items-center gap-3 px-5 py-4 hover:bg-emerald-500/10 cursor-pointer transition"
                                    >
                                        <div className="relative">
                                            <Avatar user={u} size="md" />
                                            {isOnline && (
                                                <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-slate-900 rounded-full" />
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-slate-100 text-sm truncate">{u.name}</p>
                                            <p className="text-xs text-slate-400 truncate">
                                                {isOnline ? (
                                                    <span className="text-emerald-400 font-medium">Online</span>
                                                ) : (
                                                    `Last seen ${new Date(u.lastSeen).toLocaleDateString()}`
                                                )}
                                            </p>
                                        </div>

                                        <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>

                <p className="text-center text-xs text-slate-400 mt-4">
                    Click any user to open a chat
                </p>
            </main>
        </div>
    );
}

export default Users;
