
const mongoose = require("mongoose");

const shipmentSchema = new mongoose.Schema(
    {
        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        pickupLocation: {
            address: { type: String, required: true, trim: true },
            city: { type: String, required: true, trim: true },
            state: { type: String, required: true, trim: true },
            pincode: { type: String, required: true, trim: true }
        },

        deliveryLocation: {
            address: { type: String, required: true, trim: true },
            city: { type: String, required: true, trim: true },
            state: { type: String, required: true, trim: true },
            pincode: { type: String, required: true, trim: true }
        },

        goodsType: {
            type: String,
            required: true,
            trim: true
        },

        weightKg: {
            type: Number,
            required: true,
            min: 1
        },

        dimensions: {
            lengthCm: { type: Number, min: 0 },
            widthCm: { type: Number, min: 0 },
            heightCm: { type: Number, min: 0 }
        },

        description: {
            type: String,
            trim: true,
            maxlength: 1000
        },

        pickupDate: {
            type: Date,
            required: true
        },

        status: {
            type: String,
            enum: [
                "pending",
                "matching",
                "matched",
                "booked",
                "picked_up",
                "in_transit",
                "delivered",
                "cancelled"
            ],
            default: "pending"
        },

        bookedVehicleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Vehicle",
            default: null
        },

        bookedAt: {
            type: Date,
            default: null
        },
        tracking: {
            currentLocation: {
                address: { type: String, trim: true, default: "" },
                latitude: { type: Number, default: null },
                longitude: { type: Number, default: null },
                updatedAt: { type: Date, default: null }
            },
            estimatedArrival: { type: Date, default: null },
            history: [{
                latitude: Number,
                longitude: Number,
                address: { type: String, trim: true, default: "" },
                recordedAt: { type: Date, default: Date.now }
            }],
            events: [{
                type: { type: String, enum: ["pickup_enter", "pickup_exit", "delay", "delivery_enter", "delivered", "gps"], default: "gps" },
                message: { type: String, default: "" },
                latitude: Number,
                longitude: Number,
                occurredAt: { type: Date, default: Date.now }
            }]
        },
        stops: [{
            address: { type: String, trim: true, default: "" },
            city: { type: String, trim: true, default: "" },
            state: { type: String, trim: true, default: "" },
            pincode: { type: String, trim: true, default: "" },
            sequence: { type: Number, default: 1 },
            completedAt: { type: Date, default: null }
        }],
        recurrence: {
            enabled: { type: Boolean, default: false },
            frequency: { type: String, enum: ["daily", "weekly", "monthly"], default: "weekly" },
            endDate: { type: Date, default: null },
            nextPickupDate: { type: Date, default: null }
        },
        proofOfDelivery: {
            otpHash: { type: String, default: null, select: false },
            otpVerified: { type: Boolean, default: false },
            receiverName: { type: String, trim: true, default: "" },
            signatureUrl: { type: String, default: "" },
            photoUrls: [{ type: String }],
            deliveredAt: { type: Date, default: null },
            latitude: { type: Number, default: null },
            longitude: { type: Number, default: null }
        }
    },
    {
        timestamps: true
    }
);

shipmentSchema.index({ senderId: 1, createdAt: -1 });
shipmentSchema.index({
    "pickupLocation.city": 1,
    "deliveryLocation.city": 1
});

module.exports = mongoose.model("Shipment", shipmentSchema);
