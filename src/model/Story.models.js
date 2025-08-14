import mongoose from "mongoose";

const storySchema = new mongoose.Schema({
    user : {
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        index:true
    },
    media: {
        _id: false,
        url: {
          type: String,
          required: true
        },
        mediaType: {
          type: String,
          enum: ['image', 'video'],
        },
        duration: Number // For videos
    },
    views: [{
        _id: false,
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User'
        },
        viewedAt: {
          type: Date,
          default: Date.now
        }
    }],
    expiresAt: {
        type: Date,
        default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
    }
},{timestamps:true});

// TTL index for automatic deletion
storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Story = mongoose.model('Story',storySchema);

export default Story;