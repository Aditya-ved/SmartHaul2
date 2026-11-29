
const User = require("../models/User");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const sendEmail = async ({ to, subject, text }) => {
    if (!process.env.RESEND_API_KEY) {
        if (process.env.NODE_ENV !== "production") console.info(`Email to ${to}: ${subject}\n${text}`);
        return;
    }
    await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            from: process.env.EMAIL_FROM || "SmartHaul <onboarding@resend.dev>",
            to: [to],
            subject,
            text
        })
    });
};

const generateRefreshToken = () => crypto.randomBytes(48).toString("hex");
const hashToken = (value) => crypto.createHash("sha256").update(value).digest("hex");

const generateToken = (user) => {
    return jwt.sign(
        {
            id: user._id,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
};

const register = async (req, res) => {
    try {
        const { fullName, email, phone, password, role } = req.body;

        if (!fullName || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters"
            });
        }

        const allowedRoles = [
            "sender",
            "individual_owner",
            "company_admin"
        ];

        const selectedRole = role || "sender";

        if (!allowedRoles.includes(selectedRole)) {
            return res.status(400).json({
                success: false,
                message: "Invalid registration role"
            });
        }

        const existingUser = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        const user = await User.create({
            fullName,
            email,
            phone,
            password,
            role: selectedRole
        });

        const token = generateToken(user);

        return res.status(201).json({
            success: true,
            message: "Registration successful",
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        let user = await User.findOne({
            email: email.toLowerCase().trim()
        }).select("+password +failedLoginAttempts +lockUntil +refreshTokens");

        if (user?.lockUntil && user.lockUntil > new Date()) {
            return res.status(423).json({ success: false, message: "Account temporarily locked. Try again later." });
        }

        if (!user || !(await user.comparePassword(password))) {
            if (user) {
                user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
                if (user.failedLoginAttempts >= 5) user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
                await user.save({ validateBeforeSave: false });
            }
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is not active"
            });
        }

        user.lastLoginAt = new Date();
        user.failedLoginAttempts = 0;
        user.lockUntil = null;
        await user.save();

        const token = generateToken(user);
        const refreshToken = generateRefreshToken();
        user.refreshTokens = [
            ...(user.refreshTokens || []).filter((item) => item.expiresAt > new Date()),
            { tokenHash: hashToken(refreshToken), expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }
        ];
        await user.save({ validateBeforeSave: false });

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            refreshToken,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
};

const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                phone: user.phone,
                role: user.role,
                status: user.status,
                isEmailVerified: user.isEmailVerified,
                notificationPreferences: user.notificationPreferences,
                driverAvailability: user.driverAvailability
            }
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to fetch user profile"
        });
    }
};

const updateMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });
        if (req.body.fullName?.trim()) user.fullName = req.body.fullName.trim();
        if (req.body.phone !== undefined) user.phone = req.body.phone.trim();
        if (req.body.driverAvailability && ["available", "busy", "offline"].includes(req.body.driverAvailability)) {
            user.driverAvailability = req.body.driverAvailability;
        }
        await user.save();
        res.status(200).json({ success: true, user: { id: user._id, fullName: user.fullName, email: user.email, phone: user.phone, role: user.role } });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message || "Unable to update profile" });
    }
};

const requestPasswordReset = async (req, res) => {
    const email = req.body.email?.trim().toLowerCase();
    if (!email) return res.status(400).json({ success: false, message: "Email is required" });
    const user = await User.findOne({ email });
    if (user) {
        const rawToken = crypto.randomBytes(32).toString("hex");
        user.resetPasswordToken = crypto.createHash("sha256").update(rawToken).digest("hex");
        user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
        await user.save({ validateBeforeSave: false });
        const resetUrl = `${process.env.CLIENT_ORIGIN?.split(",")[0] || "http://localhost:5173"}/reset-password/${rawToken}`;
        await sendEmail({ to: email, subject: "Reset your SmartHaul password", text: `Reset your password using this link: ${resetUrl}\nThis link expires in 30 minutes.` });
    }
    res.status(200).json({ success: true, message: "If the account exists, reset instructions have been sent." });
};

const resetPassword = async (req, res) => {
    const token = crypto.createHash("sha256").update(req.params.token).digest("hex");
    const user = await User.findOne({ resetPasswordToken: token, resetPasswordExpires: { $gt: new Date() } }).select("+resetPasswordToken +resetPasswordExpires");
    if (!user) return res.status(400).json({ success: false, message: "Reset link is invalid or has expired" });
    if (!req.body.password || req.body.password.length < 8) return res.status(400).json({ success: false, message: "Password must contain at least 8 characters" });
    user.password = req.body.password;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();
    res.status(200).json({ success: true, message: "Password reset successfully" });
};

const refreshSession = async (req, res) => {
    const refreshToken = req.body.refreshToken;
    if (!refreshToken) return res.status(400).json({ success: false, message: "Refresh token is required" });
    const tokenHash = hashToken(refreshToken);
    const user = await User.findOne({ "refreshTokens.tokenHash": tokenHash }).select("+refreshTokens");
    if (!user) return res.status(401).json({ success: false, message: "Refresh token is invalid" });
    const session = user.refreshTokens.find((item) => item.tokenHash === tokenHash && item.expiresAt > new Date());
    if (!session) return res.status(401).json({ success: false, message: "Refresh token is invalid or expired" });
    const newRefreshToken = generateRefreshToken();
    user.refreshTokens = user.refreshTokens
        .filter((item) => item.tokenHash !== tokenHash && item.expiresAt > new Date())
        .concat({ tokenHash: hashToken(newRefreshToken), expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) });
    await user.save({ validateBeforeSave: false });
    res.status(200).json({ success: true, token: generateToken(user), refreshToken: newRefreshToken });
};

const logoutAllSessions = async (req, res) => {
    const user = await User.findById(req.user.id).select("+refreshTokens");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    user.refreshTokens = [];
    await user.save({ validateBeforeSave: false });
    res.status(200).json({ success: true, message: "All sessions have been logged out" });
};

const requestEmailVerification = async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    if (user.isEmailVerified) return res.status(200).json({ success: true, message: "Email is already verified" });
    const rawToken = crypto.randomBytes(32).toString("hex");
    user.emailVerificationToken = hashToken(rawToken);
    await user.save({ validateBeforeSave: false });
    const verifyUrl = `${process.env.CLIENT_ORIGIN?.split(",")[0] || "http://localhost:5173"}/verify-email/${rawToken}`;
    await sendEmail({ to: user.email, subject: "Verify your SmartHaul email", text: `Verify your email using this link: ${verifyUrl}` });
    res.status(200).json({ success: true, message: "Verification email sent" });
};

const verifyEmail = async (req, res) => {
    const tokenHash = hashToken(req.params.token);
    const user = await User.findOne({ emailVerificationToken: tokenHash });
    if (!user) return res.status(400).json({ success: false, message: "Verification link is invalid" });
    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    await user.save({ validateBeforeSave: false });
    res.status(200).json({ success: true, message: "Email verified successfully" });
};

const updateNotificationPreferences = async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    const allowed = ["email", "sms", "push", "bookingUpdates", "paymentUpdates", "deliveryUpdates"];
    for (const key of allowed) {
        if (typeof req.body[key] === "boolean") user.notificationPreferences[key] = req.body[key];
    }
    await user.save();
    res.status(200).json({ success: true, preferences: user.notificationPreferences });
};

module.exports = {
    register, login, getMe, updateMe, requestPasswordReset, resetPassword,
    refreshSession, logoutAllSessions, requestEmailVerification, verifyEmail,
    updateNotificationPreferences
};
