const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const multer = require("multer");

// Configure Cloudinary with credentials from .env
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Cloudinary storage for avatar uploads — stores in "avatars" folder
const avatarStorage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "chatapp/avatars",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [{ width: 200, height: 200, crop: "fill" }], // auto-resize to 200x200
    },
});

// Multer middleware using Cloudinary storage
const uploadAvatar = multer({
    storage: avatarStorage,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB limit
});

module.exports = { cloudinary, uploadAvatar };
