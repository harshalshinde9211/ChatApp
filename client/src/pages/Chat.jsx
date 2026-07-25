import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Avatar component with initials fallback
function Avatar({ user, size = "md" }) {
    const sizes = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm" };
    const initials = user?.name?.charAt(0).toUpperCase() || "?";

    if (user?.avatar) {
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

// Format message timestamp
function formatTime(date) {
    return new Date(date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function Chat() {
    const { userId: otherUserId } = useParams();
    const navigate = useNavigate();
    const { user, token } = useAuth();
    const { socket, onlineUsers } = useSocket();

    const [otherUser, setOtherUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState("");
    const [loading, setLoading] = useState(true);
    const [isTyping, setIsTyping] = useState(false);

    const messagesEndRef = useRef(null);
    const typingTimeoutRef = useRef(null);

    const isOtherOnline = onlineUsers.includes(otherUserId);

    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages, scrollToBottom]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [usersRes, msgsRes] = await Promise.all([
                    axios.get(`${API_URL}/api/users`, {
                        headers: { Authorization: token },
                    }),
                    axios.get(`${API_URL}/api/messages/${otherUserId}`, {
                        headers: { Authorization: token },
                    }),
                ]);

                const found = usersRes.data.users.find((u) => u._id === otherUserId);
                setOtherUser(found || null);
                setMessages(msgsRes.data.messages);
            } catch {
                navigate("/users");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [otherUserId, token, navigate]);

    useEffect(() => {
        if (!socket) return;

        const handleNewMessage = (msg) => {
            const isRelevant =
                (msg.sender._id === otherUserId && msg.receiver._id === user.id) ||
                (msg.sender._id === user.id && msg.receiver._id === otherUserId);

            if (isRelevant) {
                setMessages((prev) => {
                    const exists = prev.some((m) => m._id === msg._id);
                    return exists ? prev : [...prev, msg];
                });
            }
        };

        const handleTyping = ({ senderId }) => {
            if (senderId === otherUserId) setIsTyping(true);
        };

        const handleStopTyping = ({ senderId }) => {
            if (senderId === otherUserId) setIsTyping(false);
        };

        socket.on("newMessage", handleNewMessage);
        socket.on("userTyping", handleTyping);
        socket.on("userStopTyping", handleStopTyping);

        return () => {
            socket.off("newMessage", handleNewMessage);
            socket.off("userTyping", handleTyping);
            socket.off("userStopTyping", handleStopTyping);
        };
    }, [socket, otherUserId, user.id]);

    const handleSend = (e) => {
        e.preventDefault();
        if (!text.trim() || !socket) return;

        socket.emit("sendMessage", { receiverId: otherUserId, text: text.trim() });
        socket.emit("stopTyping", { receiverId: otherUserId });
        setText("");

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };

    const handleTextChange = (e) => {
        setText(e.target.value);

        if (!socket) return;

        socket.emit("typing", { receiverId: otherUserId });

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            socket.emit("stopTyping", { receiverId: otherUserId });
        }, 2000);
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <svg className="w-8 h-8 text-emerald-400 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
            </div>
        );
    }

    return (
        <div className="chat-page">
            <div className="chat-shell">
                <header className="app-card chat-header flex items-center gap-3">
                    <button
                        onClick={() => navigate("/users")}
                        className="p-1.5 rounded-full hover:bg-slate-700/70 transition"
                        aria-label="Go back"
                    >
                        <svg className="w-5 h-5 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>

                    <div className="relative">
                        <Avatar user={otherUser} size="md" />
                        {isOtherOnline && (
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-slate-900 rounded-full" />
                        )}
                    </div>

                    <div className="flex-1">
                        <p className="font-semibold text-slate-100 text-sm">{otherUser?.name || "User"}</p>
                        <p className="text-xs text-slate-400">
                            {isTyping ? (
                                <span className="text-emerald-400 font-medium">typing...</span>
                            ) : isOtherOnline ? (
                                <span className="text-emerald-400 font-medium">Online</span>
                            ) : (
                                `Last seen ${otherUser?.lastSeen ? new Date(otherUser.lastSeen).toLocaleDateString() : "recently"}`
                            )}
                        </p>
                    </div>
                </header>

                <main className="chat-surface">
                    {messages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400 text-sm py-16">
                            <svg className="w-12 h-12 mb-3 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                            </svg>
                            <p>No messages yet — say hello!</p>
                        </div>
                    ) : (
                        messages.map((msg) => {
                            const isMine = msg.sender._id === user.id || msg.sender === user.id;
                            return (
                                <div
                                    key={msg._id}
                                    className={`flex items-end gap-2 ${isMine ? "flex-row-reverse" : "flex-row"}`}
                                >
                                    {!isMine && <Avatar user={otherUser} size="sm" />}

                                    <div
                                        className={`max-w-xs lg:max-w-md px-4 py-2.5 text-sm shadow-sm ${
                                            isMine ? "message-bubble-self" : "message-bubble-other"
                                        }`}
                                    >
                                        <p className="leading-relaxed break-words">{msg.text}</p>
                                        <p className={`text-xs mt-1 ${isMine ? "text-emerald-50" : "text-slate-400"} text-right`}>
                                            {formatTime(msg.createdAt)}
                                            {isMine && (
                                                <span className="ml-1">{msg.seen ? " ✓✓" : " ✓"}</span>
                                            )}
                                        </p>
                                    </div>
                                </div>
                            );
                        })
                    )}

                    {isTyping && (
                        <div className="flex items-end gap-2">
                            <Avatar user={otherUser} size="sm" />
                            <div className="bg-slate-800/80 px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm">
                                <div className="flex gap-1">
                                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:0ms]" />
                                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:150ms]" />
                                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:300ms]" />
                                </div>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </main>

                <div className="app-card chat-input-bar">
                    <form onSubmit={handleSend} className="mx-auto flex items-center gap-2">
                        <input
                            type="text"
                            value={text}
                            onChange={handleTextChange}
                            placeholder={`Message ${otherUser?.name || ""}...`}
                            autoFocus
                            className="app-input flex-1"
                        />
                        <button
                            type="submit"
                            disabled={!text.trim()}
                            className="primary-btn p-2.5"
                            aria-label="Send message"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                            </svg>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default Chat;
