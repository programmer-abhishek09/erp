const Notification = require("../models/Notification");

// GET all notifications
exports.getNotifications = async (req, res) => {
    console.log("GET /notifications hit");   // 🔥 ADD THIS

    try {
        const notifications = await Notification
            .find()
            .populate("itemId")
            .sort({ createdAt: -1 });

        res.status(200).json(notifications);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// MARK as read
exports.markAsRead = async (req, res) => {
    try {
        const { id } = req.params;

        await Notification.findByIdAndUpdate(id, { isRead: true });

        res.status(200).json({ message: "Notification marked as read" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
