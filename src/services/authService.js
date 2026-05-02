const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const SECRET = "your_secret_key"; // move to .env later

exports.register = async (data) => {
    const { name, email, password, role } = data;

    const existing = await User.findOne({ email });
    if (existing) throw new Error("User already exists");

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
        name,
        email,
        password: hashed,
        role
    });

    return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
    };
};



const ACCESS_SECRET = "access_secret";
const REFRESH_SECRET = "refresh_secret";



const hashToken = (token) =>
    crypto.createHash("sha256").update(token).digest("hex");

exports.login = async (data) => {
    const user = await User.findOne({ email: data.email });

    const isMatch = await bcrypt.compare(data.password, user.password);
    if (!isMatch) throw new Error("Invalid credentials");

    const accessToken = jwt.sign(
        { id: user._id, role: user.role },
        ACCESS_SECRET,
        { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
        { id: user._id },
        REFRESH_SECRET,
        { expiresIn: "7d" }
    );

    // 🔥 HASH before storing
    user.refreshToken = hashToken(refreshToken);
    await user.save();

    return {
        accessToken,
        refreshToken,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    };
};
exports.refresh = async (token) => {
    if (!token) throw new Error("No token");

    let decoded;
    try {
        decoded = jwt.verify(token, REFRESH_SECRET);
    } catch {
        throw new Error("Invalid token");
    }

    const user = await User.findById(decoded.id);

    const hashed = hashToken(token);

    if (!user || user.refreshToken !== hashed) {
        throw new Error("Invalid session");
    }

    // 🔥 ROTATE TOKEN
    const newRefreshToken = jwt.sign(
        { id: user._id },
        REFRESH_SECRET,
        { expiresIn: "7d" }
    );

    user.refreshToken = hashToken(newRefreshToken);
    await user.save();

    const newAccessToken = jwt.sign(
        { id: user._id, role: user.role },
        ACCESS_SECRET,
        { expiresIn: "15m" }
    );

    return { newAccessToken, newRefreshToken };
};
exports.logout = async (userId) => {
    await User.findByIdAndUpdate(userId, {
        refreshToken: null
    });

    return { message: "Logged out successfully" };
};