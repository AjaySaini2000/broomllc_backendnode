import mongoose from "mongoose";

const socialProfileSchema = new mongoose.Schema({
    user : {
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        index:true
    },
    followers : [{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        default : [],
        index:true
    }],
    following : [{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        default : [],
        index:true
    }],
    blocked_users : [{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        default : []
    }],
    muted_users : [{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        default : []
    }],
    stories : [{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Story',
        default : []
    }],
    reels : [{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Reel',
        default : []
    }],
    posts : [{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Posts',
        default : []
    }],
    saved_posts : [{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Post',
        default : []
    }],
    is_private : {
        type : Boolean,
        default : false
    },
    profile_created_at : {
        type:Date,
        default: Date.now
    },
    last_active : {
        type:Date,
        default: Date.now
    }
},{timestamps:true});

const SocialProfile = mongoose.model("SocialProfile", socialProfileSchema);

export default SocialProfile;