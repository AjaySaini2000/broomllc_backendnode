import mongoose, { mongo } from "mongoose";

const otpSchema = new mongoose.Schema({
    user : {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",  // Reference to the User model
        required: true
    },
    otp_type:{
        type:String,
        enum:["register", "login", "forgot_password"],
        required:true
    },
    otp:{
        type:String,
        required:true
    },
    expiry_time:{
        type:Date,
        index:true
    },
    created_at:{
        type:Date,
        default:Date.now
    }
},{timestamps:true});

const UserOtp = mongoose.model("UserOtp",otpSchema);

export default UserOtp;