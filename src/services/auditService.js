const Audit = require("../models/Audit");

exports.logAction = async ({ action, userId, entity, data }) => {
    await Audit.create({
        action,
        userId,
        entity,
        data
    });
};