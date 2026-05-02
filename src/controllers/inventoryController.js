const inventoryService = require("../services/inventoryService");

exports.addStock = async (req, res) => {
    try {
        const result = await inventoryService.addStock(req.body);

        res.status(200).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.removeStock = async (req, res) => {
    try {
        const result = await inventoryService.removeStock(req.body);

        res.status(200).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
exports.getInventory = async (req, res) => {
    try {
        const result = await inventoryService.getInventory();

        res.status(200).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
// const inventoryService = require("../services/inventoryService");

// existing...

exports.transferStock = async (req, res) => {
    try {
        const result = await inventoryService.transferStock(req.body);
        res.json(result);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};