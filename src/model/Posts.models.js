import mongoose from "mongoose";

const postSchema = new mongoose.Schema({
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
    media: [{
        _id: false,
        url: {
          type: String,
          required: true
        },
        mediaType: {
          type: String,
          enum: ['image', 'video'],
        },
        thumbnail : {
            type:String
        },
        duration: Number // For videos
    }],
    location: {
        type: String,
        default: '',
        trim : true
    },
    likes : [{
        type : mongoose.Schema.Types.ObjectId,
        ref : 'User'
    }],
    
},{timestamps:true});


const Posts = mongoose.model("Posts",postSchema);

export default Posts;