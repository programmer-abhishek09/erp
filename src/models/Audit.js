const mongoose = require("mongoose");

const auditSchema = new mongoose.Schema({
    action: String,
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    entity: String,
    data: Object
}, { timestamps: true });

module.exports = mongoose.model("Audit", auditSchema);