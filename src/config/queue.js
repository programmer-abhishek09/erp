const Redis = require("ioredis");
const { Queue } = require("bullmq");

const connection = new Redis({
    maxRetriesPerRequest: null   // 🔥 REQUIRED FIX
});

const notificationQueue = new Queue("notificationQueue", {
    connection
});

module.exports = notificationQueue;