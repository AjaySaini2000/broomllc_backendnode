import mongoose from "mongoose";

const commentSchema = new mongoose.Schema({
    post: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Posts",
        index: true,
    },
    reel: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Reels",
        index: true,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    text: {
        type: String,
        required: true,
        trim: true,
    },
    parentComment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Comment",
        default: null, // null means top-level comment
    }
},{timestamps:true});

const Comments = mongoose.model("Comments",commentSchema);

export default Comments;