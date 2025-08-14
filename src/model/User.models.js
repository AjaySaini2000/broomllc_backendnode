import mongoose from "mongoose";
import bcrypt from "bcrypt";

export const ROLE = {
    SUPERADMIN: 9,
    ADMIN:8,
    USER: 1,
    VENDOR_SELLER: 2,
};


const userSchema = new mongoose.Schema({
    user_name : {
        type:String,
        index : true,
        unique:true,
        lowercase: true,
        trim:true,
        default: ""
    },
    full_name : {
        type:String,
        required:true,
        trim: true,
        index:true
    },
    dob : {
        type:String,
        trim:true,
        default: ""
    },
    gender : {
        type:String,
        trim:true,
        default: ""
    },
    email : {
        type:String,
        required:true,
        unique:true,
        trim: true,
        lowercase: true,
        match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    },
     // Add password field (only used for admin accounts)
    password: {
        type: String,
        required: function() {
            return this.roles === ROLE.ADMIN || this.roles === ROLE.SUPERADMIN;
        }
    },
    contact_no : {
        type:String,
        required:true,
        unique:true,
        index:true
    },
    optional_contact_no : {
        type:String,
        default: ""
    },
    address : {
        type:String,
        default: ""
    },
    profile_photo : {
        type:String
    },
    bio: {
        type: String,
        default : ''
    },
    auth_providers: [{
        provider: {
          type: String,
          enum: ['google', 'facebook', 'apple']
        },
        provider_id: String
    }],
    fcmTokens: [{
        type: String,
        default: []
    }],
    roles: {
        type: Number,
        enum: [ROLE.SUPERADMIN, ROLE.ADMIN, ROLE.USER, ROLE.VENDOR_SELLER],
        default: ROLE.USER
    },
    social_profile : {
        type: mongoose.Schema.Types.ObjectId,
        ref : 'SocialProfile'
    },
    account_status: {
        type: String,
        enum: ['active', 'suspended', 'deactivated'],
        default: 'active'
    },
    hasUtilityProfile: {
        type: Boolean,
        default: false,
    },
    isServiceProvider:{
        type: Boolean,
        default: false,
    },
    isSocialLogin: {
        type: Boolean,
        default: false,
    },
},{ timestamps: true });

// Add password hashing middleware
userSchema.pre('save', function(next) {
    // Only hash the password if it's been modified or is new
    if (!this.isModified('password')) return next();
    
    // Only hash for admin accounts
    if (this.roles === ROLE.ADMIN || this.roles === ROLE.SUPERADMIN) {
        // Use bcrypt or similar to hash password
        this.password = bcrypt.hashSync(this.password, 10);
    }
    
    next();
});

// Pre-save hook to update the updated_at field
userSchema.pre('save', function(next) {
    this.updated_at = Date.now();
    next();
});

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;