const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema({
    itemId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Item",
        required: true,
        index: true
    },
    type: {
        type: String,
        enum: ["CREDIT", "DEBIT"],
        required: true,
        index: true
    },
    quantity: {
        type: Number,
        required: true,
        min: 1   // ✅ prevents invalid values
    },
    price: {
        type: Number,
        default: true
    },
    performedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    locationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Location",
        required: true,
        index: true
    },
    idempotencyKey: {
        type: String,
        unique: true,
        sparse: true
    }
}, { timestamps: true });

// 🔥 Indexes for performance
transactionSchema.index({ createdAt: 1 });
transactionSchema.index({ itemId: 1, createdAt: 1 });

module.exports = mongoose.model("Transaction", transactionSchema);