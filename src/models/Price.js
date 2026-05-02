const mongoose = require("mongoose");
const priceSchema = new mongoose.Schema({
    itemId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Item",
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    source: {
        type: String,
        default: "API"
    },
    lastUpdated: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });
module.exports = mongoose.model("Price", priceSchema);