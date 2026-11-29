const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
    createDocument, getDocuments, reviewDocument, createReview, createSupportTicket,
    getSupportTickets, createDispute, getDisputes, addDisputeEvidence, resolveDispute,
    getMaintenance, createMaintenance, updateTracking, getTracking,
    createProofOfDelivery, verifyDeliveryOtp, getExpiringDocuments
} = require("../controllers/trustOperationsController");

router.use(protect);
router.post("/documents", createDocument);
router.get("/documents", getDocuments);
router.patch("/documents/:id/review", reviewDocument);
router.post("/reviews", createReview);
router.post("/support", createSupportTicket);
router.get("/support", getSupportTickets);
router.post("/disputes", createDispute);
router.get("/disputes", getDisputes);
router.post("/disputes/:id/evidence", addDisputeEvidence);
router.patch("/disputes/:id/resolution", resolveDispute);
router.get("/documents/expiring", getExpiringDocuments);
router.get("/maintenance", getMaintenance);
router.post("/maintenance", createMaintenance);
router.patch("/tracking/:shipmentId", updateTracking);
router.get("/tracking/:shipmentId", getTracking);
router.post("/proof-of-delivery/:shipmentId", createProofOfDelivery);
router.post("/proof-of-delivery/:shipmentId/verify", verifyDeliveryOtp);

module.exports = router;
