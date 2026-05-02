const { getDashboard } = require("../services/dashboardService");

exports.getDashboardData = async (req, res) => {
    try {
        const data = await getDashboard();
        res.status(200).json(data);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};