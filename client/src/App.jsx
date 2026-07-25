import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Users from "./pages/Users";
import Chat from "./pages/Chat";
import { useAuth } from "./context/AuthContext";

// Redirects to /login if no token in context
function ProtectedRoute({ children }) {
    const { token } = useAuth();
    return token ? children : <Navigate to="/login" replace />;
}

// Redirects to /users if already logged in (skip login/register pages)
function PublicRoute({ children }) {
    const { token } = useAuth();
    return token ? <Navigate to="/users" replace /> : children;
}

function App() {
    return (
        <div className="app-shell">
            <BrowserRouter>
                <Routes>
                    {/* Root → users list if logged in, else login */}
                    <Route path="/" element={<Navigate to="/users" replace />} />

                    {/* Public routes — redirect away if already logged in */}
                    <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
                    <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />

                    {/* Protected routes */}
                    <Route
                        path="/users"
                        element={
                            <ProtectedRoute>
                                <Users />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/chat/:userId"
                        element={
                            <ProtectedRoute>
                                <Chat />
                            </ProtectedRoute>
                        }
                    />
                </Routes>
            </BrowserRouter>
        </div>
    );
}

export default App;
