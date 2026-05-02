const mongoose = require("mongoose");
categorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },
    description: {
        type: String,
        required: ""
    }
}, { timestamps: true });
module.exports = mongoose.model("Category", categorySchema);