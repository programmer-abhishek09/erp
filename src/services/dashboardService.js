const Inventory = require("../models/Inventory");
const Transaction = require("../models/Transaction");
const Notification = require("../models/Notification");
const redis = require("../config/redis");

exports.getDashboard = async () => {

    const cacheKey = "dashboard";

    // ================= CACHE CHECK =================
    const cached = await redis.get(cacheKey);
    if (cached) {
        console.log("⚡ Cache HIT");
        return JSON.parse(cached);
    }

    console.log("❌ Cache MISS");

    // ================= DATE SETUP =================
    const now = new Date();

    const startOfDay = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    const startOfWeek = new Date();
    startOfWeek.setDate(now.getDate() - 7);
    startOfWeek.setHours(0, 0, 0, 0);

    // ================= PARALLEL EXECUTION =================
    const [
        inventories,
        lowStockData,
        todayData,
        weeklyData,
        notifications
    ] = await Promise.all([

        // INVENTORY
        Inventory.find().lean(),

        // LOW STOCK
        Inventory.aggregate([
            {
                $lookup: {
                    from: "items",
                    localField: "itemId",
                    foreignField: "_id",
                    as: "item"
                }
            },
            { $unwind: "$item" },
            {
                $match: {
                    $expr: { $lt: ["$quantity", "$item.threshold"] }
                }
            },
            { $count: "lowStockCount" }
        ]),

        // TODAY
        Transaction.aggregate([
            { $match: { createdAt: { $gte: startOfDay } } },
            {
                $group: {
                    _id: "$type",
                    total: { $sum: "$quantity" }
                }
            }
        ]),

        // WEEKLY
        Transaction.aggregate([
            { $match: { createdAt: { $gte: startOfWeek } } },
            {
                $group: {
                    _id: "$type",
                    total: { $sum: "$quantity" }
                }
            }
        ]),

        // NOTIFICATIONS
        Notification.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .select("message type createdAt itemId")
            .populate("itemId", "name")
            .lean()
    ]);

    // ================= INVENTORY CALC =================
    const totalItems = inventories.length;
    const totalQuantity = inventories.reduce(
        (sum, inv) => sum + inv.quantity,
        0
    );

    // ================= TODAY =================
    let todayAdded = 0, todayRemoved = 0;

    todayData.forEach(t => {
        if (t._id === "CREDIT") todayAdded = t.total;
        if (t._id === "DEBIT") todayRemoved = t.total;
    });

    // ================= WEEKLY =================
    let weeklyAdded = 0, weeklyRemoved = 0;

    weeklyData.forEach(t => {
        if (t._id === "CREDIT") weeklyAdded = t.total;
        if (t._id === "DEBIT") weeklyRemoved = t.total;
    });

    // ================= FINAL RESPONSE =================
    const response = {
        totalItems,
        totalQuantity,
        lowStockItems: lowStockData[0]?.lowStockCount || 0,

        today: {
            added: todayAdded,
            removed: todayRemoved,
            net: todayAdded - todayRemoved
        },

        weekly: {
            added: weeklyAdded,
            removed: weeklyRemoved,
            net: weeklyAdded - weeklyRemoved
        },

        inventoryValue: 0, // future: price-based

        recentNotifications: notifications
    };

    // ================= CACHE STORE =================
    await redis.set(cacheKey, JSON.stringify(response), "EX", 60);

    return response;
};