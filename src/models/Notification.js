const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
    itemId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Item",
        required: true,
        index: true
    },

    type: {
        type: String,
        enum: ["LOW_STOCK", "OVER_STOCK", "LARGE_TRANSACTION"],
        required: true
    },

    message: {
        type: String,
        required: true
    },

    sentTo: {
        type: String,
        default: "admin"
    },

    channel: {
        type: String,
        enum: ["email", "sms", "system"],
        default: "system"
    },

    status: {
        type: String,
        enum: ["SUCCESS", "FAILED"],
        default: "SUCCESS"
    },

    isRead: {
        type: Boolean,
        default: false,
        index: true
    }

}, { timestamps: true });

// 🔥 Important indexes
notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ itemId: 1, isRead: 1 });

module.exports = mongoose.model("Notification", notificationSchema);