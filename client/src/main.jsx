import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { SocketProvider } from "./context/SocketContext.jsx";

createRoot(document.getElementById("root")).render(
    <StrictMode>
        {/* AuthProvider — global auth state (user, token, login, logout) */}
        <AuthProvider>
            {/* SocketProvider — Socket.io connection, online users */}
            <SocketProvider>
                <App />
            </SocketProvider>
        </AuthProvider>
    </StrictMode>
);
