import mongoose from "mongoose";

const UtilityServiceSchema = new mongoose.Schema({
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "UtilityServiceCategory",
    },
    name: {
        type: String,
        trim: true
    },
    email: {
        type: String, // e.g., "example@example.com"
    },
    contactNumber: {
        type: String, // e.g., "+1234567890"
    },
    address: {
        type: String, // e.g., "123 Main St, City, Country"
        required: true,
    },
    latitude: {
        type: String, // e.g., "37.7749"
    },
    longitude: {
        type: String, // e.g., "-122.4194"
    },
    description: {
        type: String,
        trim: true
    },
    pricePerHour: {
        type: Number,
        min: 0
    },
    availability: {
        type: String, // e.g., "Mon-Fri, 9 AM - 5 PM"
        required: true,
    },
    serviceImages: [{
        type: String, // URL or path to the image
        required: true
    }],
    licenseNumber: {
        type: String, // e.g., "ABC123456"
    },
    yearsOfExperience: {
        type: Number, // e.g., 5
        min: 0
    },
    servicesOffered: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UtilityServiceItem'
    }],
    isEmergencyServiceAvailable: {
        type: Boolean,
        default: false
    },
    EmergencyServiceRate: {
        type: Number, // e.g., 100.00
        min: 0,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    },
    provider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
    reviews: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
        rating: {
            type: Number,
            min: 1,
            max: 5
        },
        comment: {
            type: String,
            trim: true
        }
    }]

}, { timestamps: true });

const UtilityService = mongoose.model("UtilityService", UtilityServiceSchema);

export default UtilityService;