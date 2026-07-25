const express = require("express");
const router = express.Router();
const { getMessages, sendMessage } = require("../controllers/messageController");
const { protect } = require("../middleware/authMiddleware");
const { validate, messageSchema } = require("../middleware/validate");

// GET /api/messages/:userId — fetch conversation with a specific user
router.get("/:userId", protect, getMessages);

// POST /api/messages/:userId — send message (REST fallback)
router.post("/:userId", protect, validate(messageSchema), sendMessage);

module.exports = router;
