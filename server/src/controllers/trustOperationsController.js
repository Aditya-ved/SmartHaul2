const mongoose = require("mongoose");
const crypto = require("crypto");
const VerificationDocument = require("../models/VerificationDocument");
const Review = require("../models/Review");
const SupportTicket = require("../models/SupportTicket");
const Dispute = require("../models/Dispute");
const Maintenance = require("../models/Maintenance");
const Booking = require("../models/Booking");
const Shipment = require("../models/Shipment");
const Vehicle = require("../models/Vehicle");

const createDocument = async (req, res) => {
    const { type, fileName, fileUrl, vehicleId, expiresAt } = req.body;
    if (!type || !fileName || !fileUrl) return res.status(400).json({ success: false, message: "Document type, name and URL are required" });
    const document = await VerificationDocument.create({ userId: req.user.id, vehicleId: vehicleId || null, type, fileName, fileUrl, expiresAt: expiresAt ? new Date(expiresAt) : null });
    res.status(201).json({ success: true, document });
};

const getDocuments = async (req, res) => {
    const filter = req.user.role === "admin" ? {} : { userId: req.user.id };
    const documents = await VerificationDocument.find(filter).populate("vehicleId", "vehicleNumber").populate("reviewerId", "fullName").sort({ createdAt: -1 });
    res.status(200).json({ success: true, documents });
};

const reviewDocument = async (req, res) => {
    if (req.user.role !== "admin") return res.status(403).json({ success: false, message: "Admin access required" });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid document" });
    if (!["verified", "rejected"].includes(req.body.status)) return res.status(400).json({ success: false, message: "Invalid review status" });
    const document = await VerificationDocument.findByIdAndUpdate(req.params.id, { status: req.body.status, reviewerId: req.user.id, reviewerNote: req.body.reviewerNote || "" }, { returnDocument: "after" });
    if (!document) return res.status(404).json({ success: false, message: "Document not found" });
    res.status(200).json({ success: true, document });
};

const createReview = async (req, res) => {
    const { bookingId, revieweeId, rating, comment } = req.body;
    if (!mongoose.isValidObjectId(bookingId) || !mongoose.isValidObjectId(revieweeId)) return res.status(400).json({ success: false, message: "Invalid booking or reviewee" });
    if (Number(rating) < 1 || Number(rating) > 5) return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
    const existing = await Review.findOne({ bookingId });
    if (existing) return res.status(409).json({ success: false, message: "Review already submitted" });
    const review = await Review.create({ bookingId, reviewerId: req.user.id, revieweeId, rating, comment });
    res.status(201).json({ success: true, review });
};

const createSupportTicket = async (req, res) => {
    const { category, subject, description } = req.body;
    if (!subject?.trim() || !description?.trim()) return res.status(400).json({ success: false, message: "Subject and description are required" });
    const ticket = await SupportTicket.create({ senderId: req.user.id, category, subject: subject.trim(), description: description.trim() });
    res.status(201).json({ success: true, ticket });
};

const getSupportTickets = async (req, res) => {
    const filter = req.user.role === "admin" ? {} : { senderId: req.user.id };
    const tickets = await SupportTicket.find(filter).populate("senderId", "fullName email").sort({ createdAt: -1 });
    res.status(200).json({ success: true, tickets });
};

const createDispute = async (req, res) => {
    const { bookingId, category, description } = req.body;
    if (!mongoose.isValidObjectId(bookingId) || !description?.trim()) return res.status(400).json({ success: false, message: "Valid booking and description are required" });
    const dispute = await Dispute.create({ bookingId, openedBy: req.user.id, category, description });
    res.status(201).json({ success: true, dispute });
};

const getMaintenance = async (req, res) => {
    const filter = ["individual_owner", "company_admin"].includes(req.user.role) ? { ownerId: req.user.id } : {};
    const maintenance = await Maintenance.find(filter).populate("vehicleId", "vehicleNumber").sort({ scheduledFor: 1 });
    res.status(200).json({ success: true, maintenance });
};

const createMaintenance = async (req, res) => {
    const { vehicleId, type, title, scheduledFor, notes } = req.body;
    if (!mongoose.isValidObjectId(vehicleId) || !title?.trim() || !scheduledFor) return res.status(400).json({ success: false, message: "Vehicle, title and schedule are required" });
    const maintenance = await Maintenance.create({ vehicleId, ownerId: req.user.id, type, title: title.trim(), scheduledFor, notes });
    res.status(201).json({ success: true, maintenance });
};

const updateTracking = async (req, res) => {
    const { shipmentId } = req.params;
    if (!mongoose.isValidObjectId(shipmentId)) return res.status(400).json({ success: false, message: "Invalid shipment" });
    const shipment = await Shipment.findById(shipmentId);
    if (!shipment) return res.status(404).json({ success: false, message: "Shipment not found" });
    if (shipment.senderId.toString() !== req.user.id) {
        if (!shipment.bookedVehicleId) return res.status(403).json({ success: false, message: "Not authorized" });
        const vehicle = await Vehicle.findById(shipment.bookedVehicleId).select("ownerId assignedDriver");
        const authorized = vehicle && (
            vehicle.ownerId.toString() === req.user.id ||
            (vehicle.assignedDriver && vehicle.assignedDriver.toString() === req.user.id)
        );
        if (!authorized) return res.status(403).json({ success: false, message: "Not authorized" });
    }
    shipment.tracking.currentLocation = {
        address: req.body.address || "",
        latitude: req.body.latitude ?? null,
        longitude: req.body.longitude ?? null,
        updatedAt: new Date()
    };
    if (req.body.latitude != null && req.body.longitude != null) {
        shipment.tracking.history.push({
            address: req.body.address || "",
            latitude: req.body.latitude,
            longitude: req.body.longitude,
            recordedAt: new Date()
        });
        if (req.body.event) {
            shipment.tracking.events.push({
                type: ["pickup_enter", "pickup_exit", "delay", "delivery_enter", "delivered", "gps"].includes(req.body.event)
                    ? req.body.event : "gps",
                message: req.body.message || "",
                latitude: req.body.latitude,
                longitude: req.body.longitude,
                occurredAt: new Date()
            });
        }
    }
    if (req.body.estimatedArrival) shipment.tracking.estimatedArrival = new Date(req.body.estimatedArrival);
    await shipment.save();
    res.status(200).json({ success: true, tracking: shipment.tracking });
};

const createProofOfDelivery = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.shipmentId)) return res.status(400).json({ success: false, message: "Invalid shipment" });
    const shipment = await Shipment.findById(req.params.shipmentId);
    if (!shipment) return res.status(404).json({ success: false, message: "Shipment not found" });
    if (shipment.status === "delivered") return res.status(409).json({ success: false, message: "Shipment is already delivered" });
    if (!shipment.bookedVehicleId) return res.status(403).json({ success: false, message: "No vehicle is assigned" });
    const vehicle = await Vehicle.findById(shipment.bookedVehicleId).select("ownerId assignedDriver");
    if (!vehicle || (vehicle.ownerId.toString() !== req.user.id && vehicle.assignedDriver?.toString() !== req.user.id)) {
        return res.status(403).json({ success: false, message: "Only the assigned owner or driver can complete delivery" });
    }
    const otp = String(req.body.otp || "").trim();
    if (!/^\d{6}$/.test(otp)) return res.status(400).json({ success: false, message: "A 6-digit delivery OTP is required" });
    shipment.proofOfDelivery.otpHash = crypto.createHash("sha256").update(otp).digest("hex");
    shipment.proofOfDelivery.receiverName = req.body.receiverName || "";
    shipment.proofOfDelivery.signatureUrl = req.body.signatureUrl || "";
    shipment.proofOfDelivery.photoUrls = Array.isArray(req.body.photoUrls) ? req.body.photoUrls : [];
    shipment.proofOfDelivery.latitude = req.body.latitude ?? null;
    shipment.proofOfDelivery.longitude = req.body.longitude ?? null;
    shipment.proofOfDelivery.deliveredAt = new Date();
    shipment.status = "delivered";
    await shipment.save();
    res.status(200).json({ success: true, proofOfDelivery: shipment.proofOfDelivery, shipment });
};

const verifyDeliveryOtp = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.shipmentId)) return res.status(400).json({ success: false, message: "Invalid shipment" });
    const shipment = await Shipment.findById(req.params.shipmentId).select("+proofOfDelivery.otpHash");
    if (!shipment) return res.status(404).json({ success: false, message: "Shipment not found" });
    if (shipment.senderId.toString() !== req.user.id) return res.status(403).json({ success: false, message: "Only the sender can verify delivery" });
    const otpHash = crypto.createHash("sha256").update(String(req.body.otp || "")).digest("hex");
    if (!shipment.proofOfDelivery.otpHash || otpHash !== shipment.proofOfDelivery.otpHash) {
        return res.status(400).json({ success: false, message: "Invalid delivery OTP" });
    }
    shipment.proofOfDelivery.otpVerified = true;
    await shipment.save();
    res.status(200).json({ success: true, verified: true });
};

const addDisputeEvidence = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid dispute" });
    const { fileName, fileUrl } = req.body;
    if (!fileName || !fileUrl) return res.status(400).json({ success: false, message: "File name and URL are required" });
    const dispute = await Dispute.findById(req.params.id);
    if (!dispute) return res.status(404).json({ success: false, message: "Dispute not found" });
    if (dispute.openedBy.toString() !== req.user.id && req.user.role !== "admin") return res.status(403).json({ success: false, message: "Not authorized" });
    dispute.evidence.push({ fileName, fileUrl, uploadedBy: req.user.id });
    await dispute.save();
    res.status(200).json({ success: true, dispute });
};

const resolveDispute = async (req, res) => {
    if (req.user.role !== "admin") return res.status(403).json({ success: false, message: "Admin access required" });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid dispute" });
    if (!["under_review", "resolved", "rejected"].includes(req.body.status)) return res.status(400).json({ success: false, message: "Invalid dispute status" });
    const dispute = await Dispute.findByIdAndUpdate(req.params.id, {
        status: req.body.status,
        resolution: req.body.resolution || "",
        refundAmount: Math.max(Number(req.body.refundAmount) || 0, 0),
        resolvedBy: req.user.id,
        resolvedAt: req.body.status === "under_review" ? null : new Date()
    }, { returnDocument: "after" });
    if (!dispute) return res.status(404).json({ success: false, message: "Dispute not found" });
    res.status(200).json({ success: true, dispute });
};

const getTracking = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.shipmentId)) return res.status(400).json({ success: false, message: "Invalid shipment" });
    const shipment = await Shipment.findById(req.params.shipmentId);
    if (!shipment) return res.status(404).json({ success: false, message: "Shipment not found" });
    if (shipment.senderId.toString() !== req.user.id) {
        if (!shipment.bookedVehicleId) return res.status(403).json({ success: false, message: "Not authorized" });
        const vehicle = await Vehicle.findById(shipment.bookedVehicleId).select("ownerId assignedDriver");
        const authorized = vehicle && (
            vehicle.ownerId.toString() === req.user.id ||
            (vehicle.assignedDriver && vehicle.assignedDriver.toString() === req.user.id)
        );
        if (!authorized) return res.status(403).json({ success: false, message: "Not authorized" });
    }
    res.status(200).json({ success: true, status: shipment.status, tracking: shipment.tracking });
};

const getDisputes = async (req, res) => {
    const filter = req.user.role === "admin" ? {} : { openedBy: req.user.id };
    const disputes = await Dispute.find(filter).populate("bookingId openedBy", "route status fullName").sort({ createdAt: -1 });
    res.status(200).json({ success: true, disputes });
};

const getExpiringDocuments = async (req, res) => {
    if (req.user.role !== "admin") return res.status(403).json({ success: false, message: "Admin access required" });
    const inThirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const documents = await VerificationDocument.find({
        expiresAt: { $ne: null, $lte: inThirtyDays },
        status: "verified"
    }).populate("userId vehicleId", "fullName vehicleNumber").sort({ expiresAt: 1 });
    res.status(200).json({ success: true, documents });
};

module.exports = {
    createDocument, getDocuments, reviewDocument, createReview, createSupportTicket,
    getSupportTickets, createDispute, getDisputes, addDisputeEvidence, resolveDispute,
    getMaintenance, createMaintenance, updateTracking, getTracking,
    createProofOfDelivery, verifyDeliveryOtp, getExpiringDocuments
};
