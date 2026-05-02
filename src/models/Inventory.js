const mongoose = require("mongoose");

const inventorySchema = new mongoose.Schema({
    itemId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Item",
        required: true
    },
    locationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Location",
        required: true
    },
    quantity: {
        type: Number,
        default: 0,
        min: 0
    }
}, { timestamps: true });

// 🔥 Ensure one record per item-location
inventorySchema.index({ itemId: 1, locationId: 1 }, { unique: true });

// 🔥 For low stock queries
inventorySchema.index({ quantity: 1 });

module.exports = mongoose.model("Inventory", inventorySchema);