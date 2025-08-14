import mongoose from "mongoose";

const UtilityServiceCategorySchema = new mongoose.Schema({
    name: {
        type: String,
        unique: true,
        trim: true
    },
    description: {
        type: String,
        default: ''
    },
    icon: {
        type: String,
        default: ''
    },
    isActive: {
        type: Boolean,
        default: true
    },
    isParent: {
        type: Boolean,
        default: true
    },
    subcategories: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UtilityServiceCategory'
    }]
}, {
    timestamps: true
});

const UtilityServiceCategory = mongoose.model('UtilityServiceCategory', UtilityServiceCategorySchema);

export default UtilityServiceCategory;