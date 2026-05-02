const notificationQueue = require("../config/queue");
const redis = require("../config/redis");
const Transaction = require("../models/Transaction");
const Inventory = require("../models/Inventory");
const Item = require("../models/Item");
const Location = require("../models/Location");
const Notification = require("../models/Notification");
const { logAction } = require("./auditService");

const checkLowStock = async (itemId, currentQuantity) => {
    const item = await Item.findById(itemId);

    if (!item) return;
    const threshold = Number(item.threshold || 0);
    if (currentQuantity < item.threshold) {

        const existing = await Notification.findOne({
            itemId,
            type: "LOW_STOCK",
            isRead: false
        });

        if (!existing) {

            await notificationQueue.add("low-stock", {
                itemId,
                message: `Low stock alert: ${item.name} remaining ${currentQuantity}`
            });

            console.log("📤 Notification pushed to queue");

        } else {
            await Notification.updateMany(
                {
                    itemId,
                    type: "LOW_STOCK",
                    isRead: false
                },
                { isRead: true }
            );
        }
    }
};

// ================= ADD STOCK =================
exports.addStock = async (data) => {
    const {
        itemId,
        quantity,
        locationId,
        price,
        performedBy,
        idempotencyKey
    } = data;

    // 1. Idempotency check
    if (!idempotencyKey) {
        throw new Error("idempotencyKey is required");
    }

    const existing = await Transaction.findOne({ idempotencyKey });
    if (existing) {
        return {
            message: "Duplicate request ignored",
            transaction: existing,
            idempotent: true
        };
    }

    // 2. Validate inputs
    if (!itemId || !quantity || !locationId || !performedBy) {
        throw new Error("Missing required fields");
    }

    if (quantity <= 0) {
        throw new Error("Quantity must be greater than 0");
    }

    // 🔥 CRITICAL FIX (for FIFO)
    if (price === undefined || price === null) {
        throw new Error("Price is required for valuation");
    }

    if (price < 0) {
        throw new Error("Price cannot be negative");
    }

    // 3. Validate references
    const item = await Item.findById(itemId);
    if (!item) throw new Error("Item not found");

    const location = await Location.findById(locationId);
    if (!location) throw new Error("Location not found");

    // 4. Create transaction (FIFO batch)
    const transaction = await Transaction.create({
        itemId,
        type: "CREDIT",
        quantity,
        price,   // 🔥 MUST always exist
        locationId,
        performedBy,
        idempotencyKey
    });

    // 5. Update inventory
    let inventory = await Inventory.findOne({ itemId, locationId });

    if (inventory) {
        inventory.quantity += quantity;
        await inventory.save();
    } else {
        inventory = await Inventory.create({
            itemId,
            locationId,
            quantity
        });
    }

    // 6. Audit log
    await logAction({
        action: "ADD_STOCK",
        userId: performedBy,
        entity: "Inventory",
        data: { itemId, quantity, price }
    });

    // 7. Cache invalidation
    await redis.del("dashboard");

    return {
        message: "Stock added successfully",
        transaction,
        inventory
    };
};

// ================= REMOVE STOCK =================
exports.removeStock = async (data) => {
    const { itemId, quantity, locationId, performedBy, idempotencyKey } = data;

    // 1. Validate idempotency key
    if (!idempotencyKey) {
        throw new Error("idempotencyKey is required");
    }

    // 2. Check duplicate (FIXED LOGIC ✅)
    const existing = await Transaction.findOne({ idempotencyKey });
    if (existing) {
        return {
            message: "Duplicate request ignored",
            transaction: existing,
            idempotent: true
        };
    }

    // 3. Validate inputs
    if (!itemId || !quantity || !locationId || !performedBy) {
        throw new Error("Missing required fields");
    }

    if (quantity <= 0) {
        throw new Error("Quantity must be greater than 0");
    }

    // 4. Validate references
    const item = await Item.findById(itemId);
    if (!item) throw new Error("Item not found");

    const location = await Location.findById(locationId);
    if (!location) throw new Error("Location not found");

    // 5. Check inventory
    const inventory = await Inventory.findOne({ itemId, locationId });
    if (!inventory) throw new Error("No stock available");

    if (inventory.quantity < quantity) {
        throw new Error("Insufficient stock");
    }

    // 6. Create transaction
    const transaction = await Transaction.create({
        itemId,
        type: "DEBIT",
        quantity,
        locationId,
        performedBy,
        idempotencyKey
    });

    // 7. Update inventory
    inventory.quantity -= quantity;
    await inventory.save();

    // 8. Trigger low stock check
    console.log("Calling low stock check...");
    await checkLowStock(itemId, inventory.quantity);

    await logAction({
        action: "REMOVE_STOCK",
        userId: performedBy,
        entity: "Inventory",
        data: { itemId, quantity }
    });

    await redis.del("dashboard");   // 🔥 clear cache
    return {
        message: "Stock removed successfully",
        transaction,
        inventory
    };
};

// ================= GET INVENTORY =================
exports.getInventory = async () => {
    return await Inventory.find()
        .populate("itemId")
        .populate("locationId");
};
// transfe stock
exports.transferStock = async (data) => {
    const {
        itemId,
        quantity,
        fromLocation,
        toLocation,
        performedBy
    } = data;

    if (fromLocation === toLocation) {
        throw new Error("Same location");
    }

    // REMOVE from source
    await exports.removeStock({
        itemId,
        quantity,
        locationId: fromLocation,
        performedBy,
        idempotencyKey: "transfer-out-" + Date.now()
    });

    // ADD to destination
    await exports.addStock({
        itemId,
        quantity,
        locationId: toLocation,
        performedBy,
        price: 0,
        idempotencyKey: "transfer-in-" + Date.now()
    });
    await logAction({
        action: "TRANSFER_STOCK",
        userId: performedBy,
        entity: "Inventory",
        data: { itemId, quantity, fromLocation, toLocation }
    });
    return { message: "Transfer successful" };
};