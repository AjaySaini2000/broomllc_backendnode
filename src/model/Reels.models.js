import mongoose from "mongoose";

const reelsSchema = new mongoose.Schema({
    user : {
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        index:true
    },
    caption : {
        type:String,
        default:'',
        trim:true
    },
    media: {
        _id: false,
        url: {
            type: String,
            required: true
        },
        thumbnail : {
            type:String
        },
    },
    location: {
        type: String,
        default: '',
        trim : true
    },
    views: {
        type: Number,
        default: 0
    },
    likes : [{
        type : mongoose.Schema.Types.ObjectId,
        ref : 'User'
    }],
},{timestamps:true});


const Reels = mongoose.model('Reels',reelsSchema);

export default Reels;