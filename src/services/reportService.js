const Transaction = require("../models/Transaction");
const Inventory = require("../models/Inventory");

// ================= DAILY SUMMARY =================
exports.getDailySummary = async () => {
    const now = new Date();

    const start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    const result = await Transaction.aggregate([
        { $match: { createdAt: { $gte: start } } },
        {
            $group: {
                _id: "$type",
                total: { $sum: "$quantity" }
            }
        }
    ]);

    let added = 0, removed = 0;

    result.forEach(r => {
        if (r._id === "CREDIT") added = r.total;
        if (r._id === "DEBIT") removed = r.total;
    });

    return {
        added,
        removed,
        net: added - removed
    };
};

// ================= WEEKLY SUMMARY =================
exports.getWeeklySummary = async () => {
    const now = new Date();
    const start = new Date();
    start.setDate(now.getDate() - 7);
    start.setHours(0, 0, 0, 0);

    const result = await Transaction.aggregate([
        { $match: { createdAt: { $gte: start } } },
        {
            $group: {
                _id: "$type",
                total: { $sum: "$quantity" }
            }
        }
    ]);

    let added = 0, removed = 0;

    result.forEach(r => {
        if (r._id === "CREDIT") added = r.total;
        if (r._id === "DEBIT") removed = r.total;
    });

    return {
        added,
        removed,
        net: added - removed
    };
};

// ================= ITEM-WISE SUMMARY (OPTIMIZED) =================
exports.getItemWiseSummary = async () => {

    const result = await Transaction.aggregate([
        {
            $group: {
                _id: {
                    itemId: "$itemId",
                    type: "$type"
                },
                total: { $sum: "$quantity" }
            }
        },
        {
            $lookup: {
                from: "items",
                localField: "_id.itemId",
                foreignField: "_id",
                as: "item"
            }
        },
        { $unwind: "$item" },
        {
            $group: {
                _id: "$item.name",
                added: {
                    $sum: {
                        $cond: [{ $eq: ["$_id.type", "CREDIT"] }, "$total", 0]
                    }
                },
                removed: {
                    $sum: {
                        $cond: [{ $eq: ["$_id.type", "DEBIT"] }, "$total", 0]
                    }
                }
            }
        },
        {
            $project: {
                _id: 0,
                item: "$_id",
                added: 1,
                removed: 1,
                net: { $subtract: ["$added", "$removed"] }
            }
        }
    ]);

    return result;
};

// ================= INVENTORY VALUATION =================
exports.getInventoryValuation = async () => {
    const result = await Inventory.aggregate([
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
            $project: {
                item: "$item.name",
                quantity: 1,
                value: "$quantity" // placeholder (no price system yet)
            }
        }
    ]);

    return result;
};

// ================= LOW STOCK =================
exports.getLowStockItems = async () => {
    return await Inventory.aggregate([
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
        {
            $project: {
                item: "$item.name",
                quantity: 1,
                threshold: "$item.threshold"
            }
        }
    ]);
};
// inventory valuation
exports.getInventoryValuation = async () => {
    const transactions = await Transaction.find()
        .sort({ createdAt: 1 })
        .lean();

    const stock = {};
    // itemId → locationId → FIFO queue

    transactions.forEach(t => {
        const itemId = t.itemId.toString();
        const locationId = t.locationId.toString();

        if (!stock[itemId]) stock[itemId] = {};
        if (!stock[itemId][locationId]) stock[itemId][locationId] = [];

        if (t.type === "CREDIT") {
            if (t.price === undefined || t.price <= 0) return;

            stock[itemId][locationId].push({
                quantity: t.quantity,
                price: t.price
            });
        }

        if (t.type === "DEBIT") {
            let qty = t.quantity;
            const queue = stock[itemId][locationId];

            while (qty > 0 && queue.length) {
                const batch = queue[0];

                if (batch.quantity <= qty) {
                    qty -= batch.quantity;
                    queue.shift();
                } else {
                    batch.quantity -= qty;
                    qty = 0;
                }
            }
        }
    });

    // ================= CALCULATE =================

    let totalValue = 0;
    const items = [];

    Object.entries(stock).forEach(([itemId, locations]) => {
        let itemTotal = 0;
        const locationDetails = [];

        Object.entries(locations).forEach(([locationId, batches]) => {
            let locQty = 0;
            let locValue = 0;

            batches.forEach(b => {
                locQty += b.quantity;
                locValue += b.quantity * b.price;
            });

            itemTotal += locValue;
            totalValue += locValue;

            locationDetails.push({
                locationId,
                quantity: locQty,
                value: locValue
            });
        });

        items.push({
            itemId,
            value: itemTotal,
            locations: locationDetails
        });
    });

    return {
        totalValue,
        items
    };
};
exports.getStockAging = async () => {
    const transactions = await Transaction.find()
        .sort({ createdAt: 1 })
        .lean();

    const stock = {}; // itemId → locationId → FIFO

    // STEP 1: Build FIFO
    transactions.forEach(t => {
        const itemId = t.itemId.toString();
        const locationId = t.locationId.toString();

        if (!stock[itemId]) stock[itemId] = {};
        if (!stock[itemId][locationId]) stock[itemId][locationId] = [];

        if (t.type === "CREDIT") {
            if (!t.price || t.price <= 0) return;

            stock[itemId][locationId].push({
                quantity: t.quantity,
                price: t.price,
                createdAt: t.createdAt
            });
        }

        if (t.type === "DEBIT") {
            let qty = t.quantity;
            const queue = stock[itemId][locationId];

            while (qty > 0 && queue.length) {
                const batch = queue[0];

                if (batch.quantity <= qty) {
                    qty -= batch.quantity;
                    queue.shift();
                } else {
                    batch.quantity -= qty;
                    qty = 0;
                }
            }
        }
    });

    // STEP 2: Calculate aging
    const now = new Date();

    const result = [];

    Object.entries(stock).forEach(([itemId, locations]) => {
        Object.entries(locations).forEach(([locationId, batches]) => {

            const aging = {
                "0-30": 0,
                "31-60": 0,
                "61-90": 0,
                "90+": 0
            };

            batches.forEach(b => {
                const ageDays = Math.floor(
                    (now - new Date(b.createdAt)) / (1000 * 60 * 60 * 24)
                );

                if (ageDays <= 30) aging["0-30"] += b.quantity;
                else if (ageDays <= 60) aging["31-60"] += b.quantity;
                else if (ageDays <= 90) aging["61-90"] += b.quantity;
                else aging["90+"] += b.quantity;
            });

            result.push({
                itemId,
                locationId,
                aging
            });
        });
    });

    return result;
};
exports.getProfitReport = async () => {
    const transactions = await Transaction.find()
        .sort({ createdAt: 1 })
        .lean();

    const stock = {}; // FIFO

    let totalRevenue = 0;
    let totalCost = 0;

    transactions.forEach(t => {
        const id = t.itemId.toString();

        if (!stock[id]) stock[id] = [];

        // CREDIT → add batch
        if (t.type === "CREDIT") {
            if (!t.price || t.price <= 0) return;

            stock[id].push({
                quantity: t.quantity,
                price: t.price
            });
        }

        // DEBIT → sell stock
        if (t.type === "DEBIT") {
            let qty = t.quantity;

            // Revenue
            totalRevenue += qty * (t.price || 0);

            // FIFO cost
            while (qty > 0 && stock[id].length) {
                const batch = stock[id][0];

                if (batch.quantity <= qty) {
                    totalCost += batch.quantity * batch.price;
                    qty -= batch.quantity;
                    stock[id].shift();
                } else {
                    totalCost += qty * batch.price;
                    batch.quantity -= qty;
                    qty = 0;
                }
            }
        }
    });

    return {
        revenue: totalRevenue,
        cost: totalCost,
        profit: totalRevenue - totalCost
    };
};

// token key
/*
curl -X POST http://localhost:5000/api/auth/login \
-H "Content-Type: application/json" \
-d '{
  "email": "abhi@test.com",
  "password": "Password@123"
}'
 */