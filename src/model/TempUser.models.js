import mongoose from "mongoose";

const tempUserSchema = new mongoose.Schema({
    full_name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    contact_no: {
        type: String,
        required: true,
        unique:true
    }
}, { timestamps: true });

const TempUser = mongoose.model("TempUser", tempUserSchema);

export default TempUser;
