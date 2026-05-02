const { verifyToken, allowRoles } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/validate");
const { addStockSchema } = require("../validations/inventoryValidation");
const express = require("express");
const router = express.Router();

const { addStock, removeStock, getInventory, transferStock } = require("../controllers/inventoryController");

router.post(
    "/add",
    verifyToken,
    allowRoles("ADMIN"),
    addStock
);

router.post(
    "/remove",
    verifyToken,
    allowRoles("ADMIN"),
    removeStock
);
router.post("/transfer", verifyToken, allowRoles("ADMIN"), transferStock);
router.get("/", getInventory);

module.exports = router;



