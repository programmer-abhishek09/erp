const reportService = require("../services/reportService");
exports.getDailySummary = async (req, res) => {
    try {
        const result = await reportService.getDailySummary();
        res.status(200).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
exports.getWeeklySummary = async (req, res) => {
    try {
        const result = await reportService.getWeeklySummary();
        res.status(200).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
exports.getItemWiseSummary = async (req, res) => {
    try {
        const result = await reportService.getItemWiseSummary();
        res.status(200).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}
exports.getInventoryValuation = async (req, res) => {
    try {
        const result = await reportService.getInventoryValuation();
        res.status(200).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
// low stock
exports.getLowStockItems = async (req, res) => {
    try {
        const result = await reportService.getLowStockItems();
        res.status(200).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
// stock aging
exports.getStockAging = async (req, res) => {
    try {
        const result = await reportService.getStockAging();
        res.status(200).json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
exports.getProfitReport = async (req, res) => {
    try {
        const data = await reportService.getProfitReport();
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};