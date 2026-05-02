const mongoose = require("mongoose");
const notificatonSettingsSchema = new mongoose.Schema({
    itemId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Item",
        required: true,
        unique: true
    },
    minThreshold: {
        type: Number,
        default: 0
    },
    maxThreshold: {
        type: Number,
        default: 1000
    },
    alertLimit: {
        type: Number,
        default: 100
    },
    notifyEmail: {
        type: String,
        default: null
    },
    enableEmail: {
        type: Boolean,
        default: true
    },
    enableSms: {
        type: Boolean,
        default: false
    }

}, { timestamps: true });
module.exports = mongoose.model("NotificationSetting", notificatonSettingsSchema);