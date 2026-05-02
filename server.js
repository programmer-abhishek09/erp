const express = require("express");
const connectDB = require("./src/config/db");


const app = express();

// Connect DB
connectDB();

// Middleware
app.use(express.json());

// Routes
const inventoryRoutes = require("./src/routes/inventoryRoutes");
app.use("/api/inventory", inventoryRoutes);
// Daily report
const reportRoutes = require("./src/routes/reportRoutes");
app.use("/api/reports", reportRoutes);
// app.use("/api/reports", reportRoutes);
app.use("/api/notifications", require("./src/routes/notificationRoutes"));
// dashboard
app.use("/api/dashboard", require("./src/routes/dashboardRoutes"));

app.use("/api/auth", require("./src/routes/authRoutes"));

// Test route
app.get("/", (req, res) => {
    res.send("Mini ERP Backend Running");
});
const cookieParser = require("cookie-parser");

app.use(cookieParser());
// Start server
const PORT = 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});