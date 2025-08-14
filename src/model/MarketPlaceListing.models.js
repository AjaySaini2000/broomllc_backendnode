import mongoose from "mongoose";

const marketplaceListingSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    title: {
        type: String,
        required: true,
        trim: true,
    },
    description: {
        type: String,
        required: true,
        trim: true,
    },
    price: {
        type: Number,
        required: true,
        min: 0,
    },
    currency: {
        type: String,
        required: true,
    },
    images: [
        {
            type: String,
            required: true,
        },
    ],
    condition: {
        type: String,
        enum: ["new", "used", "good", "poor"],
        required: true,
    },
    address: {
        type: String,
        required: true,
    },
    latitude:{
        type: String
    },
    longitude : {
        type: String
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ListingCategory",
        required: true,
    },
    availability: {
        type: String,
        enum: ["available", "sold"],
        default: "available",
    },
    tags: [
        {
            type: String,
            trim: true,
        },
    ],
}, { timestamps: true });

const MarketplaceListing = mongoose.model("MarketplaceListing", marketplaceListingSchema);

export default MarketplaceListing;