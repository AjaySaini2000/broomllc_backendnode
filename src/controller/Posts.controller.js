import Comment from "../model/Comments.models.js";
import Posts from "../model/Posts.models.js";
import User from "../model/User.models.js";
import SocialProfile from "../model/UserSocialProfile.models.js";

import fs from "fs";
import { promises as fsPromises } from 'fs';
import path from "path";


const DEFAULT_VIDEO_PLACEHOLDER = process.env.DEFAULT_VIDEO_PLACEHOLDER;

const createPost = async (req, res) => {
    try {
        const userId = req.user.id;
        const { caption, location } = req.body;
        const files = req.files;

        if (!files?.length) {
            return res.status(400).json({
                code: 400,
                status: false,
                message: 'At least one media file is required'
            });
        }

        // Process media with MIME + extension check
        const media = files.map(file => {
            if (!file?.path) return null;

            let mediaType = '';
            const mime = file.mimetype?.toLowerCase() || '';
            const ext = file.originalname.split('.').pop().toLowerCase();

            // MIME check
            if (mime.startsWith("image/")) {
                mediaType = 'image';
            } else if (mime.startsWith("video/")) {
                mediaType = 'video';
            }
            
            // Extension fallback
            if (!mediaType) {
                if (['jpg', 'jpeg', 'png', 'gif','webp'].includes(ext)) {
                    mediaType = 'image';
                } else if (['mp4', 'mov', 'avi', 'mkv'].includes(ext)) {
                    mediaType = 'video';
                }
            }

            if (!mediaType) {
                console.log('Invalid file:', file.originalname);
                return null;
            }

            return {
                url: file.path.replace(/\\/g, '/'),
                mediaType
            };
        }).filter(Boolean);

        if (media.length === 0) {
            return res.status(400).json({
                code: 400,
                status: false,
                message: 'No valid image/video files found'
            });
        }

        const newPost = await Posts.create({
            user: userId,
            caption: caption || '',
            media,
            location: location || '',
        });

        await SocialProfile.findOneAndUpdate(
            { user: userId },
            { $push: { posts: newPost._id } }
        );

        return res.status(201).json({
            code: 201,
            status: true,
            message: 'Post created successfully',
        });

    } catch (error) {
        console.error("Post error:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Server error",
            error: error.message
        });
    }
};

const getUserPosts = async (req, res) => {
    try {
        const profileId = req.params.id || req.user.id;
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
        if (String(profileId) !== String(req.user.id)) {
            const socialProfile = await SocialProfile.findOne({ user: profileId });
            if (socialProfile?.is_private) {
            const isFollower = socialProfile.followers.some(
                follower => String(follower) === String(req.user.id)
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
    
        // Fetch posts with pagination
        const totalPosts = await Posts.countDocuments({ user: profileId });
        const posts = await Posts.find({ user: profileId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .select('media caption location likes createdAt')
            .lean();
    
        // Process posts: add counts, isLiked flag, and thumbnail logic with comment count
        const postsWithCounts = await Promise.all(
            posts.map(async (post) => {
            // Count comments for this post
            const commentCount = await Comment.countDocuments({ post: post._id });
            
            let thumbnail = null;
            if (post.media && post.media.length > 0) {
                const firstMedia = post.media[0];
                if (firstMedia.mediaType === "image") {
                thumbnail = { url: firstMedia.url, mediaType: "image" };
                } else if (firstMedia.mediaType === "video") {
                thumbnail = {
                    url: firstMedia.thumbnail ? firstMedia.thumbnail : DEFAULT_VIDEO_PLACEHOLDER,
                    mediaType: "image"
                };
                }
            }
            
            return {
                ...post,
                hasMultiple: post.media?.length > 1,
                likesCount: post.likes ? post.likes.length : 0,
                commentsCount: commentCount,
                isLiked: post.likes ? post.likes.map(String).includes(String(req.user.id)) : false,
                thumbnail
            };
            })
        );
    
        return res.status(200).json({
            code: 200,
            status: true,
            message: "User posts fetched successfully",
            data: {
            posts: postsWithCounts,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalPosts / limit),
                totalPosts: totalPosts,
                hasNextPage: skip + posts.length < totalPosts
            }
            }
        });
    } catch (error) {
      console.error("Error while showing user posts", error);
      return res.status(500).json({
        code: 500,
        status: false,
        message: "Server side error",
        error: error.message
      });
    }
};

const deletePosts = async (req,res) => {
    try {

        const userId = req.user.id;
        const postId = req.params.id;

        // checking if posts exists

        const post = await Posts.findById(postId);

        if (!post) {
            return res.status(404).json({
                code:404,
                status:false,
                message:"no post found"
            });
        };

        // checking if the user is owner of the post

        if (String(post.user) !== String(userId)) {
            return res.status(403).json({
                code:403,
                status:false,
                message:"you are not authorize to delete this post"
            });
        };

        // Delete associated media files (Only images)
        if (post.media && post.media.length > 0) {
            for (const mediaItem of post.media) {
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

        // deleting this post
        await Posts.findByIdAndDelete(postId);

        // updating social profile by removing the post reference 
        await SocialProfile.findOneAndUpdate(
            {user : userId},
            {$pull : {posts : postId}},
            {new:true}
        );

        return res.status(200).json({
            code:200,
            status:true,
            message:'post deleted sucessfully',
        });
        
    } catch (error) {
        console.error("error while deleting posts",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};

const postLikes = async(req,res) => {
    try {

        const userId = req.user.id;
        const postId = req.params.id;

        // find the post 
        const post = await Posts.findById(postId);

        if (!post) {
            return res.status(404).json({
                code:404,
                status:false,
                message:"post not found"
            });
        };

        // check if the user alredy liked the post
        if (post.likes.includes(userId)) {
            return res.status(400).json({
                code:400,
                status:false,
                message:'post already liked'
            });
        };

        // Add the user ID to the likes array
        post.likes.push(userId);
        await post.save();

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Post liked successfully",
            data: post.likes.length // Return the updated like count
        });

        
    } catch (error) {
        console.error("error while liking post",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};

const postUnlike = async(req,res) => {
    try {
        const userId = req.user.id;
        const postId = req.params.id;
    
        // Find the post
        const post = await Posts.findById(postId);
        if (!post) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Post not found"
            });
        }
    
        // Check if the user has not liked the post yet
        if (!post.likes.includes(userId)) {
            return res.status(400).json({
                code: 400,
                status: false,
                message: "You have not liked this post"
            });
        }
    
        // Remove the userId from the likes array
        post.likes = post.likes.filter(likeId => String(likeId) !== String(userId));
        await post.save();
    
        return res.status(200).json({
            code: 200,
            status: true,
            message: "Post unliked successfully"
        });
    } catch (error) {
        console.error("Error while unliking post:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Server side error",
            error: error.message
        });
    };
};

const getPostLikes = async (req, res) => {
    try {
        const postId = req.params.id;
    
        // Find the post and populate the likes field with basic user details
        const post = await Posts.findById(postId)
            .populate("likes", "user_name profile_photo")
            .lean();
    
        if (!post) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Post not found"
            });
        }
    
        // Return only the likes array
        return res.status(200).json({
            code: 200,
            status: true,
            likesData: post.likes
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
  
export {createPost, getUserPosts, deletePosts, postLikes, postUnlike, getPostLikes};