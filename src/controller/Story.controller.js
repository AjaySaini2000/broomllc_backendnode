import Story from "../model/Story.models.js";
import fs from 'fs/promises';
import path from 'path';
import SocialProfile from "../model/UserSocialProfile.models.js";

const createStory = async(req,res) => {
    try {

        const userId = req.user.id;
        const file = req.file;

        if (!file) {
            return res.status(400).json({
                code : 400,
                status : false,
                message : "Media file is required"
            });
        };

        // media type 
        const mediaType = file.mimetype.startsWith('image/') ? 'image' : 'video';

        const story = await Story.create({
            user : userId,
            media : {
                url : file.path.replace(/\\/g, '/'),
                mediaType
            }
        });

        return res.status(201).json({
            code:201,
            status:true,
            message:"story created sucessfully",
            data : story
        });
        
    } catch (error) {
        console.error("error while creating story",error);
        return res.status(500).json({
            code:500,
            status : false,
            message:"server side error",
            error:error.message
        });
    };
};

const getOwnStory = async(req,res) => {
    try {
        const userId = req.user.id;
        // Filter for stories that haven't expired (active stories)
        const stories = await Story.find({ 
          user: userId, 
          expiresAt: { $gt: new Date() } 
        })
          .sort({ createdAt: -1 })
          .lean();
    
        return res.status(200).json({
          code: 200,
          status: true,
          message: "User's active stories retrieved sucessfully",
          data: stories
        });
    } catch (error) {
        console.error("Error retrieving user's stories:", error);
        return res.status(500).json({
          code: 500,
          status: false,
          message: "Server side error",
          error: error.message
        });
    };
};

const deleteStory = async (req, res) => {
    try {
        const userId = req.user.id;
        const storyId = req.params.id;

        // Find the story
        const story = await Story.findById(storyId);
        if (!story) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "No post found with this ID"
            });
        }

        // Check if the user is authorized to delete the story
        if (String(story.user) !== String(userId)) {
            return res.status(403).json({
                code: 403,
                status: false,
                message: "You are not authorized to delete this story"
            });
        }

         // Extract the old file path from the media URL
        const oldFilePath = path.resolve(story.media.url);

        try {
            // Check if the file exists and delete it asynchronously
            await fs.access(oldFilePath);
            await fs.unlink(oldFilePath);
        } catch (fileError) {
            // Log the error if the file does not exist or cannot be deleted
            console.error("Error accessing or deleting file:", fileError);
        }

        // Delete the story from the database
        await Story.findByIdAndDelete(storyId);

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Story deleted successfully"
        });

    } catch (error) {
        console.error("Error while deleting story:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Internal Server Error"
        });
    }
};

const getUserFollowerStories = async (req, res) => {
    try {
        const currentUser = req.user.id;

        const currentSocialProfile = await SocialProfile.findOne({ user: currentUser });

        if (!currentSocialProfile) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Social profile not found for this current user"
            });
        }

        // Get the list of users the current user is following
        const followingIds = currentSocialProfile.following || [];

        // Fetch stories and populate user details, excluding the 'views' field
        const stories = await Story.find({
            user: { $in: followingIds }
        })
        .select('-views') // Exclude the 'views' field from the response
        .populate('user', 'user_name profile_photo')
        .sort({ createdAt: -1 })
        .lean();

        // Group stories by user
        const groupedStories = stories.reduce((acc, story) => {
            const userId = story.user._id.toString();
            if (!acc[userId]) {
                acc[userId] = {
                    user: story.user,
                    stories: []
                };
            }
            acc[userId].stories.push({
                _id: story._id,
                media: story.media,
                expiresAt: story.expiresAt,
                createdAt: story.createdAt,
                updatedAt: story.updatedAt
            });
            return acc;
        }, {});

        // Convert the grouped stories object to an array
        const groupedStoriesArray = Object.values(groupedStories);

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Data fetched successfully of user following stories",
            data: groupedStoriesArray
        });

    } catch (error) {
        console.error("Error while fetching user follower stories:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Internal Server Error",
            error: error.message
        });
    }
};

export {createStory, getOwnStory,getUserFollowerStories ,deleteStory};