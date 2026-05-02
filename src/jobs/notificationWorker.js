const { Worker } = require("bullmq");
const Redis = require("ioredis");
const Notification = require("../models/Notification");

const connection = new Redis({
    maxRetriesPerRequest: null   // 🔥 REQUIRED
});

const worker = new Worker(
    "notificationQueue",
    async job => {
        const { itemId, message } = job.data;

        await Notification.create({
            itemId,
            type: "LOW_STOCK",
            message,
            sentTo: "admin",
            isRead: false
        });

        console.log("📩 Notification saved");
    },
    { connection }
);

console.log("🚀 Worker running...");