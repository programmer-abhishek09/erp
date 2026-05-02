const mongoose = require("mongoose");
const locationSchema = new mongoose.Schema({
    zone: {
        type: String,
        required: true
    },
    rack: {
        type: String,
        default: null
    },
    shelf: {
        type: String,
        default: null
    },
    Description: String
},
    { timestamps: true });
module.exports = mongoose.model("Location", locationSchema);