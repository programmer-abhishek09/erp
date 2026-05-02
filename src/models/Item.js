const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        index: true
    },
    categoryId: {
        type: String,
        ref: "Category"
    },
    unit: {
        type: String,
        enum: ["kgs", "litre", "bags"],
        required: true
    },
    threshold: {
        type: Number,
        default: 5,
        min: 0,
        index: true
    }
}, { timestamps: true });

module.exports = mongoose.model("Item", itemSchema);