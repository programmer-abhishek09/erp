

const express = require("express");
const router = express.Router();

const {
    getDailySummary,
    getItemWiseSummary,
    getWeeklySummary,
    getLowStockItems,
    getInventoryValuation,  // ✅ ADD THIS
    getStockAging,
    getProfitReport
} = require("../controllers/reportController");
// const { getStockAging } = require("../services/reportService");

router.get("/daily", getDailySummary);
router.get("/weekly", getWeeklySummary);
router.get("/item-wise", getItemWiseSummary);
router.get("/valuation", getInventoryValuation); // now it works
router.get("/low-stock", getLowStockItems);
router.get("/low-stock", getStockAging);
router.get("/stock-aging", getStockAging);
router.get("/profit", getProfitReport);
module.exports = router;