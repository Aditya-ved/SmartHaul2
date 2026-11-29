
const express = require("express");

const {
    register,
    login,
    getMe,
    updateMe,
    requestPasswordReset,
    resetPassword,
    refreshSession,
    logoutAllSessions,
    requestEmailVerification,
    verifyEmail,
    updateNotificationPreferences
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.patch("/me", protect, updateMe);
router.post("/forgot-password", requestPasswordReset);
router.patch("/reset-password/:token", resetPassword);
router.post("/refresh", refreshSession);
router.post("/logout-all", protect, logoutAllSessions);
router.post("/email-verification", protect, requestEmailVerification);
router.post("/verify-email/:token", verifyEmail);
router.patch("/notification-preferences", protect, updateNotificationPreferences);

module.exports = router;
