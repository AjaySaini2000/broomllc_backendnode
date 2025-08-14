import mongoose from "mongoose";

const listingCategorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    image: {
        type: String,
        default: null,
    },
    parentCategory: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ListingCategory",
        default: null,
    },
}, { timestamps: true });

const ListingCategory = mongoose.model("ListingCategory", listingCategorySchema);

export default ListingCategory;