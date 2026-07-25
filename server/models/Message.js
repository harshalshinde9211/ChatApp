const mongoose = require("mongoose");

// Stores one chat message between two users
const messageSchema = new mongoose.Schema(
    {
        // Who sent the message
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        // Who receives the message (1-on-1 chat)
        receiver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        // Message content
        text: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000,
        },
        // Track if receiver has seen the message
        seen: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true, // createdAt = message timestamp
    }
);

// Index to quickly fetch conversation between two users
messageSchema.index({ sender: 1, receiver: 1 });

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
