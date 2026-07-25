const Message = require("../models/Message");

// GET /api/messages/:userId — fetch conversation between logged-in user and :userId
const getMessages = async (req, res) => {
    try {
        const myId = req.user._id;
        const otherId = req.params.userId;

        // Fetch messages in both directions (sent and received)
        const messages = await Message.find({
            $or: [
                { sender: myId, receiver: otherId },
                { sender: otherId, receiver: myId },
            ],
        })
            .sort({ createdAt: 1 }) // oldest first
            .populate("sender", "name avatar")
            .populate("receiver", "name avatar");

        // Mark messages from the other user as seen
        await Message.updateMany(
            { sender: otherId, receiver: myId, seen: false },
            { seen: true }
        );

        res.json({ messages });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// POST /api/messages/:userId — send a message (REST fallback, socket is primary)
const sendMessage = async (req, res) => {
    try {
        const { text } = req.body;
        const message = await Message.create({
            sender: req.user._id,
            receiver: req.params.userId,
            text,
        });

        const populated = await message.populate([
            { path: "sender", select: "name avatar" },
            { path: "receiver", select: "name avatar" },
        ]);

        res.status(201).json({ message: populated });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getMessages, sendMessage };
