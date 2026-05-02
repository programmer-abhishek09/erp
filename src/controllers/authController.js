const authService = require("../services/authService");

exports.register = async (req, res) => {
    try {
        const user = await authService.register(req.body);
        res.json(user);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

exports.login = async (req, res) => {
    try {
        const data = await authService.login(req.body);

        res.cookie("refreshToken", data.refreshToken, {
            httpOnly: true,
            secure: false, // true in production (HTTPS)
            sameSite: "strict",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.json({
            accessToken: data.accessToken,
            user: data.user
        });

    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};
exports.refresh = async (req, res) => {
    try {
        const token = req.cookies.refreshToken;

        const data = await authService.refresh(token);

        res.cookie("refreshToken", data.newRefreshToken, {
            httpOnly: true,
            secure: false,
            sameSite: "strict"
        });

        res.json({ accessToken: data.newAccessToken });

    } catch (err) {
        res.status(401).json({ error: err.message });
    }
};

exports.logout = async (req, res) => {
    await User.findByIdAndUpdate(req.user.id, {
        refreshToken: null
    });

    res.clearCookie("refreshToken");

    res.json({ message: "Logged out" });
};