const express = require("express");
const router = express.Router();
const { getAllUsers } = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");

// GET /api/users — all users except current user (protected)
router.get("/", protect, getAllUsers);

module.exports = router;
