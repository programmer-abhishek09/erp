const Joi = require("joi");

exports.addStockSchema = Joi.object({
    itemId: Joi.string().required(),
    quantity: Joi.number().positive().required(),
    locationId: Joi.string().required(),
    performedBy: Joi.string().required(),
    price: Joi.number().optional(),
    idempotencyKey: Joi.string().required()
});