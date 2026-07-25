import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";

// ─── Socket Context ───────────────────────────────────────────────────────
// Creates and manages a single Socket.io connection shared across the app.
// Any component can call useSocket() to get the socket and online users.

const SocketContext = createContext(null);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export function SocketProvider({ children }) {
    const { token } = useAuth();
    const socketRef = useRef(null);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        if (!token) {
            // No token — disconnect any existing socket
            if (socketRef.current) {
                socketRef.current.disconnect();
                socketRef.current = null;
                setSocket(null);
            }
            return;
        }

        // Connect to socket server with JWT auth
        const newSocket = io(SOCKET_URL, {
            auth: { token },
            transports: ["websocket"],
        });

        newSocket.on("connect", () => {
            console.log("🟢 Socket connected:", newSocket.id);
        });

        newSocket.on("onlineUsers", (users) => {
            setOnlineUsers(users);
        });

        newSocket.on("disconnect", () => {
            console.log("🔴 Socket disconnected");
        });

        socketRef.current = newSocket;
        setSocket(newSocket);

        // Clean up on unmount or when token changes
        return () => {
            newSocket.disconnect();
            socketRef.current = null;
            setSocket(null);
        };
    }, [token]);

    return (
        <SocketContext.Provider value={{ socket, onlineUsers }}>
            {children}
        </SocketContext.Provider>
    );
}

export function useSocket() {
    const ctx = useContext(SocketContext);
    if (!ctx) throw new Error("useSocket must be used inside SocketProvider");
    return ctx;
}
