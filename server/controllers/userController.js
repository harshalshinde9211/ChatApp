const User = require("../models/User");

// GET /api/users — returns all users except the logged-in user
const getAllUsers = async (req, res) => {
    try {
        // Exclude password, exclude current user
        const users = await User.find({ _id: { $ne: req.user._id } })
            .select("-password")
            .sort({ name: 1 });

        res.json({ users });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getAllUsers };
