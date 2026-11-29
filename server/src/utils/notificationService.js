const Notification = require("../models/Notification");
const User = require("../models/User");

const templates = {
    booking_request: (message) => ({ title: "New booking request", message }),
    booking_status: (message) => ({ title: "Booking status updated", message }),
    shipment_status: (message) => ({ title: "Shipment status updated", message }),
    payment_status: (message) => ({ title: "Payment update", message }),
    document_review: (message) => ({ title: "Document review update", message }),
    dispute_update: (message) => ({ title: "Dispute update", message })
};

const sendEmail = async (user, subject, text) => {
    if (!process.env.RESEND_API_KEY || !user.notificationPreferences?.email) return;
    await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            from: process.env.EMAIL_FROM || "SmartHaul <onboarding@resend.dev>",
            to: [user.email],
            subject,
            text
        })
    });
};

const notify = async ({ userId, type, message, link = "", metadata = {} }) => {
    const user = await User.findById(userId).select("+notificationPreferences");
    if (!user) return null;
    const template = templates[type] || ((value) => ({ title: "SmartHaul notification", message: value }));
    const content = template(message);
    const notification = await Notification.create({
        userId,
        type,
        title: content.title,
        message: content.message,
        link,
        metadata
    });
    await sendEmail(user, content.title, content.message).catch((error) => {
        console.error("Notification email failed:", error.message);
    });
    return notification;
};

module.exports = { notify, templates };
