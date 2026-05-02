const express = require("express");
const router = express.Router();

const {
    getNotifications,
    markAsRead
} = require("../controllers/notificationController");

// GET all notifications
router.get("/", getNotifications);

// MARK notification as read
router.put("/:id/read", markAsRead);

module.exports = router;