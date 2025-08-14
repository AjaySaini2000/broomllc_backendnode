import mongoose from "mongoose";

const UtilityServiceSchema = new mongoose.Schema({
    name :{
        type: String,
        trim: true
    },
    category:{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'UtilityServiceCategory',
    },
    isActive: {
        type: Boolean,
        default: true
    }
},{timestamps: true});

const UtilityServiceItem = mongoose.model("UtilityServiceItem", UtilityServiceSchema);
export default UtilityServiceItem;