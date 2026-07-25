const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const messageRoutes = require("./routes/messageRoutes");
const User = require("./models/User");
const Message = require("./models/Message");

dotenv.config();

const app = express();

// ─── Security: Helmet sets safe HTTP headers ───────────────────────────────
app.use(helmet());

// ─── CORS: Allow all origins ───────────────────────────────────────────────
app.use(
    cors({
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    })
);

// ─── Rate Limiting: Prevent brute-force on auth routes ─────────────────────
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes window
    max: 20,                   // max 20 requests per window per IP
    message: { message: "Too many requests, please try again after 15 minutes" },
    standardHeaders: true,
    legacyHeaders: false,
});

// General rate limit for all API routes
const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { message: "Too many requests" },
    standardHeaders: true,
    legacyHeaders: false,
});

app.use(express.json());
app.use("/api", generalLimiter);

app.get("/", (req, res) => {
    res.json({ message: "Chat App Server Running", status: "ok" });
});

// ─── Routes ────────────────────────────────────────────────────────────────
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);

// ─── HTTP Server (needed for Socket.io) ────────────────────────────────────
const server = http.createServer(app);

// ─── Socket.io Setup ───────────────────────────────────────────────────────
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"],
    },
});

// Map of userId -> socketId to track online users
const onlineUsers = new Map();

// Socket.io middleware: verify JWT on connection
io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
        return next(new Error("Authentication required"));
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = decoded.id;
        next();
    } catch {
        next(new Error("Invalid token"));
    }
});

io.on("connection", async (socket) => {
    const userId = socket.userId;
    console.log(`✅ User connected: ${userId}`);

    // Register user as online
    onlineUsers.set(userId, socket.id);
    await User.findByIdAndUpdate(userId, { isOnline: true });

    // Broadcast updated online users list to everyone
    io.emit("onlineUsers", Array.from(onlineUsers.keys()));

    // ── Send Message ──────────────────────────────────────────────────────
    socket.on("sendMessage", async ({ receiverId, text }) => {
        try {
            if (!text || !text.trim()) return;

            // Save message to MongoDB
            const message = await Message.create({
                sender: userId,
                receiver: receiverId,
                text: text.trim(),
            });

            const populated = await message.populate([
                { path: "sender", select: "name avatar" },
                { path: "receiver", select: "name avatar" },
            ]);

            // Emit to receiver if they are online
            const receiverSocketId = onlineUsers.get(receiverId);
            if (receiverSocketId) {
                io.to(receiverSocketId).emit("newMessage", populated);
            }

            // Emit back to sender to confirm delivery
            socket.emit("newMessage", populated);
        } catch (err) {
            socket.emit("messageError", { message: "Failed to send message" });
        }
    });

    // ── Typing indicator ──────────────────────────────────────────────────
    socket.on("typing", ({ receiverId }) => {
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
            io.to(receiverSocketId).emit("userTyping", { senderId: userId });
        }
    });

    socket.on("stopTyping", ({ receiverId }) => {
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
            io.to(receiverSocketId).emit("userStopTyping", { senderId: userId });
        }
    });

    // ── Disconnect ────────────────────────────────────────────────────────
    socket.on("disconnect", async () => {
        console.log(`❌ User disconnected: ${userId}`);
        onlineUsers.delete(userId);
        await User.findByIdAndUpdate(userId, {
            isOnline: false,
            lastSeen: new Date(),
        });
        io.emit("onlineUsers", Array.from(onlineUsers.keys()));
    });
});

// ─── Start Server ──────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();
        server.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
        });
    } catch (error) {
        console.log("❌ Startup Error:", error.message);
        process.exit(1);
    }
};

startServer();
