const express = require("express");
const router = express.Router();
const { register, login, getMe, uploadAvatar } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { validate, registerSchema, loginSchema } = require("../middleware/validate");
const { uploadAvatar: multerUpload } = require("../config/cloudinary");

// Public routes — validated with Joi before hitting controller
router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);

// Protected routes
router.get("/me", protect, getMe);
router.post("/upload-avatar", protect, multerUpload.single("avatar"), uploadAvatar);

module.exports = router;
