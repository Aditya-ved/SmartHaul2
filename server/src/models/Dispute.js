const mongoose = require("mongoose");

const disputeSchema = new mongoose.Schema({
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, index: true },
    openedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    category: { type: String, enum: ["damage", "delay", "payment", "capacity", "conduct", "other"], required: true },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    status: { type: String, enum: ["open", "under_review", "resolved", "rejected"], default: "open", index: true },
    resolution: { type: String, trim: true, default: "" },
    evidence: [{
        fileName: { type: String, required: true },
        fileUrl: { type: String, required: true },
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        uploadedAt: { type: Date, default: Date.now }
    }],
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    resolvedAt: { type: Date, default: null },
    refundAmount: { type: Number, min: 0, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model("Dispute", disputeSchema);
