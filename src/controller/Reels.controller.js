import Reels from "../model/Reels.models.js";
import User from "../model/User.models.js";
import SocialProfile from "../model/UserSocialProfile.models.js";
import Comments from "../model/Comments.models.js";



const createReel = async(req,res) => {
    try {

        const userId = req.user.id;
        const { caption, location } = req.body;
        const file = req.file;

        if (!file) {
            return res.status(400).json({
                code:400,
                status:false,
                message:"file is required for posting reel"
            });
        };

        // Check that the file is indeed a video
        let isVideo = false;
        const mime = file.mimetype?.toLowerCase() || "";
        const ext = file.originalname.split(".").pop().toLowerCase();
        if (mime.startsWith("video/") || ["mp4", "mov", "avi", "mkv"].includes(ext)) {
        isVideo = true;
        }
        if (!isVideo) {
        return res.status(400).json({
            code: 400,
            status: false,
            message: "Only video files are allowed for reels",
        });
        }

         

        // Create new reel
        const newReel = await Reels.create({
            user: userId,
            caption: caption || '',
            media: {
                url: file.path.replace(/\\/g, '/'), // Normalize path
                thumbnail: process.env.DEFAULT_VIDEO_PLACEHOLDER || "", 
            },
            location: location || '',
            views: 0,
            likes: []
        });

        // Update user's social profile
        await SocialProfile.findOneAndUpdate(
            { user: userId },
            { $push: { reels: newReel._id } },
            { new: true }
        );

        return res.status(201).json({
            code: 201,
            status: true,
            message: 'Reel created successfully',
        });
        
    } catch (error) {
        console.error("error while posting reel",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
        });
    };
};

const feedReel = async(req,res) => {
    try {

        const userId = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;

        // get user's following list
        const userProfile = await SocialProfile.findOne({user:userId});
        const following = userProfile?.following || [];

        // get reels from followed users
        let followingReels = [];

        if (following.length > 0) {
            followingReels = await Reels.find({user : {$in : following}})
            .sort({ createdAt: -1 })
            .limit(Math.floor(limit * 0.5))  //50 % of reels will be from followers
            .populate('user', 'user_name full_name profile_photo')
            .lean();
        }

        // Get remaining reels from non-followed users (excluding private accounts)

        const remainingLimit = limit - followingReels.length;

        // Find private accounts that user doesn't follow
        const privateProfiles = await SocialProfile.find({
            is_private: true,
            user: { $nin: [...following, userId] }
        }).select('user');

        const excludedUsers = privateProfiles.map(profile => profile.user);

        // Get trending reels excluding already fetched ones
        const followingReelIds = followingReels.map(reel => reel._id);

        let trendingReels = [];
        if (remainingLimit > 0) {
            trendingReels = await Reels.find({
                _id: { $nin: followingReelIds },
                user: { $nin: [...excludedUsers, userId] }
            })
                .sort({ views: -1, likes: -1, createdAt: -1 })
                .limit(remainingLimit)
                .populate('user', 'username full_name profile_photo')
                .lean();
        }

        // Combine reels
        let reels = [...followingReels, ...trendingReels];

        // Shuffle to mix following and trending
        reels = reels.sort(() => Math.random() - 0.5);

        // For each reel, add additional data
        for (let i = 0; i < reels.length; i++) {
            // Count comments
            const commentsCount = await Comments.countDocuments({ reel: reels[i]._id });
            
            reels[i] = {
                ...reels[i],
                likesCount: reels[i].likes?.length || 0,
                commentsCount: commentsCount,
                isLiked: reels[i].likes?.includes(userId) || false
            };
        }

        // Get total count for pagination
        const totalReels = await Reels.countDocuments({
            user: { $nin: excludedUsers }
        });

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Reels feed fetched successfully",
            data: {
                reels,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(totalReels / limit),
                    hasNextPage: skip + reels.length < totalReels
                }
            }
        });
        
    } catch (error) {
        console.error("Error fetching user reels feed:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Server side error",
            error: error.message
        });
    }
};

const getUserReels = async (req, res) => {
    try {
        const profileId = req.params.id || req.user.id;
        const userId = req.user.id;
        
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;

        // Check if user exists
        const user = await User.findById(profileId);
        if (!user) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "User not found"
            });
        }

        // Check privacy settings if not the profile owner
        if (String(profileId) !== String(userId)) {
            const socialProfile = await SocialProfile.findOne({ user: profileId });
            if (socialProfile?.is_private) {
                const isFollower = socialProfile.followers.some(
                    follower => String(follower) === String(userId)
                );
                if (!isFollower) {
                    return res.status(403).json({
                        code: 403,
                        status: false,
                        message: "This account is private",
                        isPrivate: true
                    });
                }
            }
        }

        // Get total count for pagination
        const totalReels = await Reels.countDocuments({ user: profileId });

        // Fetch reels
        const reels = await Reels.find({ user: profileId })
            .sort({ createdAt: -1 })
            .populate('user', 'user_name full_name profile_photo')
            .skip(skip)
            .limit(limit)
            .lean();

        // Add additional data
        const reelsWithCounts = await Promise.all(reels.map(async (reel) => {
            const commentsCount = await Comments.countDocuments({ reel: reel._id });
            
            return {
                ...reel,
                likesCount: reel.likes?.length || 0,
                commentsCount: commentsCount,
                isLiked: reel.likes ? reel.likes.map(String).includes(String(req.user.id)) : false,
            };
        }));

        return res.status(200).json({
            code: 200,
            status: true,
            message: "User reels fetched successfully",
            data: {
                reels: reelsWithCounts,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(totalReels / limit),
                    totalReels,
                    hasNextPage: skip + reels.length < totalReels
                }
            }
        });

    } catch (error) {
        console.error("Error fetching user reels:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Server side error",
            error: error.message
        });
    }
};

const viewReel = async (req, res) => {
    try {
        const reelId = req.params.id;
        
        // Check if reel exists
        const reel = await Reels.findById(reelId);
        
        if (!reel) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Reel not found"
            });
        }
        
        // Increment view count
        await Reels.findByIdAndUpdate(reelId, { $inc: { views: 1 } });
        
        return res.status(200).json({
            code: 200,
            status: true,
            message: "View counted successfully"
        });
        
    } catch (error) {
        console.error("Error viewing reel:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Server side error",
            error: error.message
        });
    }
};

const likeReel = async(req,res) => {
    try {

        const userId = req.user.id;
        const reelId = req.params.id;

        // find the reel 
        const reel = await Reels.findById(reelId);

        if (!reel) {
            return res.status(404).json({
                code:404,
                status:false,
                message:"reel not found"
            });
        };

        // check if the user alredy liked the reel
        if (reel.likes.includes(userId)) {
            return res.status(400).json({
                code:400,
                status:false,
                message:'reel already liked'
            });
        };

        // Add the user ID to the likes array
        reel.likes.push(userId);
        await reel.save();

        return res.status(200).json({
            code: 200,
            status: true,
            message: "reel liked successfully",
            data: reel.likes.length // Return the updated like count
        });
        
    } catch (error) {
        console.error("error while liking reel",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};

const unlikeReel = async(req,res) => {
    try {
        const userId = req.user.id;
        const reelId = req.params.id;
    
        // Find the reel
        const reel = await Reels.findById(reelId);
        if (!reel) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Reel not found"
            });
        }
    
        // Check if the user has not liked the reel yet
        if (!reel.likes.includes(userId)) {
            return res.status(400).json({
                code: 400,
                status: false,
                message: "You have not liked this reel"
            });
        }
    
        // Remove the userId from the likes array
        reel.likes = reel.likes.filter(likeId => String(likeId) !== String(userId));
        await reel.save();
    
        return res.status(200).json({
            code: 200,
            status: true,
            message: "Reel unliked successfully"
        });
    } catch (error) {
        console.error("Error while unliking reel:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Server side error",
            error: error.message
        });
    };
};

const likeListReel = async(req,res) => {
    try {
        const reelId = req.params.id;
    
        // Find the reel and populate the likes field with basic user details
        const reel = await Reels.findById(reelId)
            .populate("likes", "user_name profile_photo")
            .lean();
    
        if (!reel) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Reel not found"
            });
        }
    
        // Return only the likes array
        return res.status(200).json({
            code: 200,
            status: true,
            likesData: reel.likes
        });
    } catch (error) {
        console.error("Error retrieving like list:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Server side error",
            error: error.message
        });
    }
};

const commentOnReel = async(req,res) => {
    try {
        const reelId =  req.params.id;
        const {text} = req.body;
        const userId = req.user.id;

        if (!text) {
            return res.status(400).json({
                code:400,
                status:false,
                message:"text is required for comments"
            });
        };

        const newComment = await Comments.create({
            reel : reelId,
            user : userId,
            text,
            parentComment: null
        });

        return res.status(201).json({
            code : 201,
            status : true,
            message : "comment created successfully",
            data : newComment
        });
        
    } catch (error) {
        console.error("error while creating comments",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};

const replyCommentOnReel = async(req,res) => {
    try {

        const parentCommentId = req.params.id
        const {text} = req.body;
        const userId = req.user.id;

        if (!text) {
            return res.status(400).json({
                code:400,
                status:false,
                message:"text is required for replying to comments"
            });
        };

        // validating parent comment exists
        const parentComment = await Comments.findById(parentCommentId);
        if (!parentComment) {
            return res.status(404).json({
                code:404,
                status:false,
                message:"parent comment id not found"
            });
        };

        const reply = await Comments.create({
            reel :  parentComment.reel,
            user : userId,
            text,
            parentComment : parentCommentId
        });

        return res.status(201).json({
            code:201,
            status:true,
            message:"reply posted successfully",
        })
        
    } catch (error) {
        console.error("error while replying to comemnt",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};

const getAllCommentsOnReel = async(req,res) => {
    try {

        const reelId = req.params.id;

        // fetching first parent comments first
        const comments = await Comments.find({reel: reelId, parentComment:null})
        .sort({createdAt:-1})
        .populate("user", "user_name full_name profile_photo")
        .lean();

        // for each top level comments , we will fetch its replies
        const commentsWithReplies = await Promise.all(
            comments.map(async (comment) => {
                const replies = await Comments.find({ parentComment: comment._id})
                .sort({createdAt: 1}) //older replies first
                .populate("user" ,"user_name full_name profile_photo")
                .lean();
                return {...comment, replies};
            })
        );

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Comments retrieved successfully",
            data: commentsWithReplies,
        });

        
    } catch (error) {
        console.error("error while getting all comments",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};

const deleteCommentOnReel = async (req, res) => {
    try {
        const commentId = req.params.id;
        const userId = req.user.id;
    
        // Find the comment
        const comment = await Comments.findById(commentId);
        if (!comment) {
            return res.status(404).json({
            code: 404,
            status: false,
            message: "Comment not found",
            });
        }
    
        // Ensure that the logged-in user is the owner of the comment
        if (String(comment.user) !== String(userId)) {
            return res.status(403).json({
            code: 403,
            status: false,
            message: "You are not authorized to delete this comment",
            });
        }
    
        // Delete the comment
        await Comments.findByIdAndDelete(commentId);
    
        // Optionally, delete all direct replies to this comment (cascade deletion)
        await Comments.deleteMany({ parentComment: commentId });
    
        return res.status(200).json({
            code: 200,
            status: true,
            message: "Comment and its replies deleted successfully",
      });
    } catch (error) {
        console.error("Error deleting comment:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Server side error",
            error: error.message,
        });
    }
};

const deleteReel = async(req,res) => {
    try {

        const userId = req.user.id;
        const reelId = req.params.id;
        
        // checking if reels exists

        const reel = await Reels.findById(reelId);

        if (!reel) {
            return res.status(404).json({
                code:404,
                status:false,
                message:"no reel found"
            });
        };

        // checking if the user is owner of the reel

        if (String(reel.user) !== String(userId)) {
            return res.status(403).json({
                code:403,
                status:false,
                message:"you are not authorize to delete this reel"
            });
        };

        // Delete associated media files (Only images)
        if (reel.media && reel.media.length > 0) {
            for (const mediaItem of reel.media) {
                try {
                    const mediaPath = path.resolve(mediaItem.url);
                    
                    if (fs.existsSync(mediaPath)) {
                        await fsPromises.unlink(mediaPath);
                        console.log(`Deleted media file: ${mediaPath}`);
                    } else {
                        console.warn(`Media file not found: ${mediaPath}`);
                    }
                } catch (fileError) {
                    console.error(`Error deleting media file: ${mediaItem.url}`, fileError);
                }
            }
        }

        // deleting this reel
        await Reels.findByIdAndDelete(reelId);

        // updating social profile by removing the reel reference 
        await SocialProfile.findOneAndUpdate(
            {user : userId},
            {$pull : {reels : reelId}},
            {new:true}
        );

        return res.status(200).json({
            code:200,
            status:true,
            message:'reel deleted sucessfully',
        });
        
    } catch (error) {
        console.error("error while deleting reel",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};

export {createReel, getUserReels, feedReel, viewReel, likeReel, unlikeReel, likeListReel, commentOnReel, replyCommentOnReel, getAllCommentsOnReel, deleteCommentOnReel, deleteReel};