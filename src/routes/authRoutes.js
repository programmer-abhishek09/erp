const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middleware/authMiddleware");

// ✅ IMPORT ALL CONTROLLERS
const {
    register,
    login,
    refresh,
    logout
} = require("../controllers/authController");

// routes
router.post("/register", register);
router.post("/login", login);

// new routes
router.post("/refresh", refresh);
router.post("/logout", verifyToken, logout);

module.exports = router;