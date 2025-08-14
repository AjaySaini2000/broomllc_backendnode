import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
    sender : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'User',
        index:true
    },
    recipient : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'User',
        index : true
    },
    content : {
        type : String,
        trim : true
    },
    delivered : {
        type : Boolean,
        default : false
    },
    read : {
        type  :Boolean,
        default : false
    }
},{timestamps:true});

messageSchema.index({ createdAt: -1, _id: -1 });
const Chats = mongoose.model("Chats",messageSchema);

export default Chats;