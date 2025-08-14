import mongoose from "mongoose";
import Posts from "../model/Posts.models.js";
import User from "../model/User.models.js";
import SocialProfile from "../model/UserSocialProfile.models.js";
import fs from "fs";
import jwt  from "jsonwebtoken";
import Reels from "../model/Reels.models.js";
import Comments from "../model/Comments.models.js";
import admin from "../firebase.js";


const completeRegistrationUser = async (req,res) => {
    try {

        const {full_name, user_name, dob, gender, email, contact_no, optional_contact_no, address, bio, fcmToken } = req.body;

        if (!full_name || !email || !contact_no) {
            return res.status(400).json({
                code : 400,
                status : false,
                message: 'Missing Required Fields {full_name, email, contact_no}'
            })
        };

        
        // processing profile photo of user if provided
        let profile_photo = req.file ? req.file.path.replace(/\\/g, '/') : null ;


        // User validation if already registered
        const existingUser = await User.findOne({ contact_no });
        if (existingUser) {
            return res.status(400).json({
                code: 400,
                status: false,
                message: "User with this contact already exists"
            });
        }

        const newUser = await User.create({
            user_name: user_name || '',
            full_name : full_name||'',
            dob : dob || '',
            gender : gender || '',
            email ,
            contact_no,
            optional_contact_no,
            address,
            bio,
            profile_photo,
            roles: 1, // default role for normal user
            account_status: 'active',
            fcmTokens: fcmToken ? [fcmToken] : [], // Initialize with fcmToken if provided
        });

        // Auto-create a social profile for the new user
        const socialProfile = await SocialProfile.create({ user: newUser._id });

        // Link social profile to user
        newUser.social_profile = socialProfile._id;

        await newUser.save();

        // generate jwt tokens
        const token = jwt.sign(
            { 
                id: newUser._id,
                contact_no: newUser.contact_no,
                roles: newUser.roles
            },
            process.env.JWT_SECRET_KEY,
            { expiresIn: '7d' }
        );

        // Send push notification if fcmToken is provided
        if (fcmToken) {
            const message = {
                notification: {
                    title: 'Welcome to SWOPINFO!',
                    body: `Hello ${newUser.full_name}, your profile has been successfully created!`,
                },
                token: fcmToken, // Send to the single token provided
            };

            try {
                await admin.messaging().send(message);
                console.log('Push notification sent successfully for registration');
            } catch (error) {
                console.error('Error sending push notification:', error);
                // Optionally remove invalid token
                if (error.code === 'messaging/registration-token-not-registered') {
                    newUser.fcmTokens = newUser.fcmTokens.filter(token => token !== fcmToken);
                    await newUser.save();
                }
            }
        }

        return res.status(201).json({
            code:201,
            status:true,
            message:"user successfully completed profile",
            token:token,
            data: {
                _id: newUser._id,
                user_name: newUser.user_name,
                full_name: newUser.full_name,
                dob: newUser.dob,
                gender: newUser.gender,
                email: newUser.email,
                contact_no: newUser.contact_no,
                optional_contact_no: newUser.optional_contact_no,
                address: newUser.address,
                bio: newUser.bio,
                profile_photo: newUser.profile_photo,
                roles: newUser.roles,
                account_status: newUser.account_status,
                social_profile: newUser.social_profile
            }
        })
        
    } catch (error) {
        return res.status(500).json({
            code:500,
            status:false,
            message:error.message
        })
    }
};

const userLogin = async (req, res) => {
    try {
        const { contact_no, fcmToken } = req.body;

        // Validate contact_no
        if (!contact_no) {
            return res.status(400).json({
                code: 400,
                status: false,
                message: 'Missing required field: contact_no',
            });
        }

        // Find user
        const existingUser = await User.findOne({ contact_no });
        if (!existingUser) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: 'Not a registered number',
            });
        }

        // Check account status
        if (existingUser.account_status === 'suspended') {
            return res.status(403).json({
                code: 403,
                status: false,
                message: 'Your account has been suspended. Please contact support to reactivate!',
            });
        }
        if (existingUser.account_status === 'deactivated') {
            return res.status(403).json({
                code: 403,
                status: false,
                message: 'Your account has been deactivated. Please contact support to reactivate!',
            });
        }

        // Save FCM token if provided
        if (fcmToken) {
            if (!existingUser.fcmTokens.includes(fcmToken)) {
                existingUser.fcmTokens.push(fcmToken);
                await existingUser.save(); // Save the updated user document
            }
        }

        // Prepare user data for response
        const userData = {
            _id: existingUser._id,
            user_name: existingUser.user_name,
            full_name: existingUser.full_name,
            email: existingUser.email,
            profile_photo: existingUser.profile_photo,
            isSocialLogin: existingUser.isSocialLogin,
        };

        // Generate JWT token
        const token = jwt.sign(
            { id: existingUser._id, contact_no: existingUser.contact_no, roles: existingUser.roles },
            process.env.JWT_SECRET_KEY,
            { expiresIn: '7d' }
        );

        // Update last active
        await SocialProfile.findOneAndUpdate(
            { user: existingUser._id },
            { $set: { last_active: new Date() } }
        );

        // Send push notification to user's devices
        if (existingUser.fcmTokens.length > 0) {
            const message = {
                notification: {
                    title: 'Welcome Back!',
                    body: `Hello ${existingUser.full_name}, you have successfully logged in to SWOPINFO!`,
                },
                tokens: existingUser.fcmTokens.filter(token => token), // Array of tokens
            };

            try {
                const response = await admin.messaging().sendEachForMulticast(message);
                console.log('Push notification sent successfully:', response);
                // Handle failed tokens
                if (response.failureCount > 0) {
                    const failedTokens = [];
                    response.responses.forEach((resp, idx) => {
                        if (!resp.success && resp.error) {
                            failedTokens.push(message.tokens[idx]);
                        }
                    });
                    if (failedTokens.length > 0) {
                        existingUser.fcmTokens = existingUser.fcmTokens.filter(token => !failedTokens.includes(token));
                        await existingUser.save();
                        console.log('Removed invalid tokens:', failedTokens);
                    }
                }
            } catch (error) {
                console.error('Error sending push notification:', JSON.stringify(error, null, 2));
            }
        }

        return res.status(200).json({
            code: 200,
            status: true,
            message: 'Login successful',
            token,
            data: userData,
        });
    } catch (error) {
        console.error('Server side error during login process:', JSON.stringify(error, null, 2));
        return res.status(500).json({
            code: 500,
            status: false,
            message: 'Server side error during login process',
            error: error.message,
        });
    }
};

const updateUserProfile = async (req, res) => {
    try {
      const userId = req.user.id; // auth middleware sets req.user
      const {
        full_name,
        user_name,
        dob,
        gender,
        email,
        optional_contact_no,
        address,
        bio,
      } = req.body;
  
      // Retrieve the current user document
      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          code: 404,
          status: false,
          message: "User not found",
        });
      }
  
      // Prepare update object; update only fields that are provided
      const updatedData = {};
      if (full_name !== undefined) updatedData.full_name = full_name;
      if (dob !== undefined) updatedData.dob = dob;
      if (gender !== undefined) updatedData.gender = gender;
      if (email !== undefined) updatedData.email = email;
      if (optional_contact_no !== undefined) updatedData.optional_contact_no = optional_contact_no;
      if (address !== undefined) updatedData.address = address;
      if (bio !== undefined) updatedData.bio = bio;
  
      // Check if a new user_name is provided and is different from the current value
      if (user_name && user_name !== user.user_name) {
        // Check if another user already has the provided user_name
        const existingUser = await User.findOne({ user_name: user_name });
        if (existingUser && String(existingUser._id) !== String(user._id)) {
          return res.status(400).json({
            code: 400,
            status: false,
            message: "Username already in use",
          });
        }
        updatedData.user_name = user_name;
      }
  
      // Process file if exists
      if (req.file) {
        const oldFilePath = user.profile_photo;
        // If an old file exists, delete it
        if (oldFilePath && fs.existsSync(oldFilePath)) {
          fs.unlink(oldFilePath, (err) => {
            if (err) {
              console.error("Error deleting old file:", err);
            }
          });
        }
        // Normalize new file path (replace backslashes with forward slashes)
        const newFile = req.file.path.replace(/\\/g, '/');
        updatedData.profile_photo = newFile;
      }
  
      // Update the user document with the provided data
      const updatedUser = await User.findByIdAndUpdate(userId, updatedData, { new: true });
  
      return res.status(200).json({
        code: 200,
        status: true,
        message: "User profile updated successfully",
        data: updatedUser,
      });
    } catch (error) {
      console.error("Server Side Error", error);
      return res.status(500).json({
        code: 500,
        status: false,
        message: "Server Side Error",
        error: error.message,
      });
    }
};

const userProfileView = async (req, res) => {
    try {
        const profileId = req.params.id || req.user.id;
        
        // Fetch the user document
        const user = await User.findById(profileId);
        if (!user) {
            return res.status(404).json({
            code: 404,
            status: false,
            message: "No User Found with this id"
            });
        }
        
        // Fetch the social profile (populated for detailed relationship info)
        const socialProfile = await SocialProfile.findOne({ user: profileId })
            .populate("followers", "user_name full_name profile_photo")
            .populate("following", "user_name full_name profile_photo");
            
        if (!socialProfile) {
            return res.status(404).json({
            code: 404,
            status: false,
            message: "Social profile not found"
            });
        }
        
        // Determine if the logged-in user is following the viewed profile
        let isFollowing = false;
        if (socialProfile.followers && socialProfile.followers.length > 0) {
            isFollowing = socialProfile.followers.some(
            follower => String(follower._id) === String(req.user.id)
            );
        }
        
        // Determine if the viewed profile is following the logged-in user.
        let isFollowedBy = false;
        if (socialProfile.following && socialProfile.following.length > 0) {
            isFollowedBy = socialProfile.following.some(
            following => String(following._id) === String(req.user.id)
            );
        }
        
        const isOwner = String(profileId) === String(req.user.id);
        
        // If the profile is private and the viewer is not a follower (and not the owner)
        if (!isOwner && socialProfile.is_private && !isFollowing) {
            return res.status(200).json({
            code: 200,
            status: true,
            isFollowing,
            isFollowedBy,
            data: {
                user: {
                user_name: user.user_name,
                full_name: user.full_name,
                profile_photo: user.profile_photo,
                bio: user.bio,
                dob: user.dob,
                address : user.address,
                gender : user.gender,          
                },
                social: {
                posts_count: socialProfile.posts ? socialProfile.posts.length : 0,
                followers_count: socialProfile.followers ? socialProfile.followers.length : 0,
                following_count: socialProfile.following ? socialProfile.following.length : 0,
                }
            }
            });
        }
        
        // For allowed access (either owner or permitted follower), return full details
        const combinedProfile = {
            _id: user._id,
            user_name: user.user_name,
            full_name: user.full_name,
            profile_photo: user.profile_photo,
            bio: user.bio,
            email: user.email,
            dob: user.dob,
            address : user.address,
            gender : user.gender,
            // Additional user fields as needed.
            social: {
            is_private: socialProfile.is_private,
            followers_count: socialProfile.followers ? socialProfile.followers.length : 0,
            following_count: socialProfile.following ? socialProfile.following.length : 0,
            posts_count: socialProfile.posts ? socialProfile.posts.length : 0,
            // You could include a small subset of follower/following details if desired.
            }
        };
        
        return res.status(200).json({
            code: 200,
            status: true,
            isFollowing,
            isFollowedBy,
            data: combinedProfile
        });
      
    } catch (error) {
      console.error("error while user profile view", error);
      return res.status(500).json({
        code: 500,
        status: false,
        message: "Server Side Error",
        error: error.message
      });
    }
};  

const searchUsers = async (req,res) => {
    try {

        const {q} = req.query

        if (!q) {
            return res.status(400).json({
                code:400,
                status:false,
                message:"Missing search query"
            });
        };

        // building regex for case insensitive search for username , name or email

        const regex = new RegExp(q,"i");
        const users = await User.find({
            $or : [{user_name: regex}, {full_name: regex}, {email: regex}]
        }) 
        .select("user_name full_name email profile_photo")

        return res.status(200).json({
            code:200,
            status:true,
            message:"fetched successfully",
            data : users
        })
        
    } catch (error) {
        console.error("error while searching user",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};

const userFollow = async (req,res) => {
    try {
        
        const targetUserId = req.params.id;
        const currentUserId = req.user.id;

        // cant follow yourself
        if (String(targetUserId) === String(currentUserId)) {
            return res.status(400).json({
                code:400,
                status:false,
                message:"you cant follow yourself"
            });
        };

        // Check if target user exists
        const targetUser = await User.findById(targetUserId);
        if (!targetUser) {
        return res.status(404).json({
            code: 404,
            status: false,
            message: "Target user not found"
        });
        }

        // find both social profiles

        const currentUserProfile = await SocialProfile.findOne({user:currentUserId});
        const targetUserProfile = await SocialProfile.findOne({user:targetUserId});

        if (!currentUserProfile || !targetUserProfile) {
            return res.status(404).json({
                code:404,
                status:false,
                message:"Social profile not found"
            })
        };

        // check if already following
        if (targetUserProfile.followers.includes(currentUserId)) {
            return res.status(400).json({
                code:400,
                status:false,
                message:"you already follow this user"
            });
        };

        // add currentUser to targer user's followers
        targetUserProfile.followers.push(currentUserId);
        await targetUserProfile.save();

        // add target user to current user's following list
        currentUserProfile.following.push(targetUserId);
        await currentUserProfile.save();

        return res.status(200).json({
            code:200,
            status:true,
            message:`you are now following ${targetUser.user_name}`
        });
        
    } catch (error) {
        console.error("error while following user",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error : error.message
        });
    };
};

const userUnfollow = async (req,res) => {
    try {

        const targetUserId = req.params.id;  //user to unfollow
        const  currentUserId = req.user.id //logged in user

        //preventing unfollowing user itself
        if (String(currentUserId) === String(targetUserId)) {
            return res.status(400).json({
                code:400,
                status:false,
                message:"Invalid Operation"
            });
        };

        // checking if target user exists
        const userExists = await User.findById(targetUserId);
        if (!userExists) {
            return res.status(404).json({
                code:404,
                status:false,
                message:"user not found"
            });
        };

        //get social profiles

        const targetSocialProfile = await SocialProfile.findOne({user:targetUserId});
        const currentSocialProfile = await SocialProfile.findOne({user : currentUserId});

        if (!targetSocialProfile || !currentSocialProfile) {
            return res.status(404).json({
                code:404,
                status:false,
                message:"social profiles not found"
            });
        };

        // Check if actually following
        if (!targetSocialProfile.followers.some(follower => String(follower) === String(currentUserId))) {
            return res.status(400).json({
              code: 400,
              status: false,
              message: "You are not following this user"
            });
        };

         // Remove currentUser from targetUser's followers
         targetSocialProfile.followers = targetSocialProfile.followers.filter(
            id => String(id) !== String(currentUserId)
        );
        await targetSocialProfile.save();
        
        // Remove targetUser from currentUser's following
        currentSocialProfile.following = currentSocialProfile.following.filter(
            id => String(id) !== String(targetUserId)
        );
        await currentSocialProfile.save();


        return res.status(200).json({
            code:200,
            status:true,
            message:`You have unfollowed ${userExists.user_name}`
        })


        
    } catch (error) {
        console.error("error while unfollowing user",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        })
    }
};

const getFollowersList = async(req,res) => {
    try {

        const getCurrentUser = req.params.id || req.user.id;

        // Validate ObjectId
        if (req.params.id && !mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                code: 400,
                status: false,
                message: "Invalid user ID format",
            });
        }

        const socialProfile = await SocialProfile.findOne({user : getCurrentUser});

        if (!socialProfile) {
            return res.status(404).json({
                code : 404,
                status : false,
                message : "social profile not found"
            });
        };

        // fetch followers and populate user details 
        const followers = await User.find({_id:{$in : socialProfile.followers}})
        .select('user_name profile_photo')
        .lean()

        //flag to indicate if the current user follows each follower
        const followersWithFlag = followers.map(follower => ({
            ...follower,
            isFollowing: socialProfile.following.includes(follower._id)
        }));

        return res.status(200).json({
            code:200,
            status:true,
            message:"followers list fetched sucessfully",
            data : followersWithFlag
        });
        
    } catch (error) {
        console.error("errow while fetching list of followers",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};


const getFollowingList = async(req,res) => {
    try {

        const getCurrentUser = req.params.id || req.user.id;

        // Validate ObjectId
        if (req.params.id && !mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                code: 400,
                status: false,
                message: "Invalid user ID format",
            });
        }

        const socialProfile = await SocialProfile.findOne({ user:getCurrentUser });
        if (!socialProfile) {
            return res.status(404).json({
                code:404,
                status:false,
                message:"no social profile found"
            });
        };

        // fetch following user 
        const following = await User.find({_id : {$in : socialProfile.following}})
        .select('user_name profile_photo')
        .lean()

        //flag to indicate if the current user follows each follower
        const followingWithFlag = following.map(user => ({
            ...user,
            isFollowing: socialProfile.following.includes(user._id)
        }));

        return res.status(200).json({
            code:200,
            status:true,
            message:"following list fetched successfully",
            data  : followingWithFlag
        });
        
    } catch (error) {
        console.error("error while fetching following lsit",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};

const getHomeFeed = async (req, res) => {
	try {
		const userId = req.user.id;
		const limit = 12;
		const cursor = req.query.cursor 
		? JSON.parse(Buffer.from(req.query.cursor, 'base64').toString()) 
		: null;

		// Get user's social profile
		const socialProfile = await SocialProfile.findOne({ user: userId })
			.populate('following blocked_users muted_users')
			.lean();

		// Base post query (following + self posts)
		const postQuery = {
			user: { 
				$in: [...socialProfile.following.map(f => f._id), userId],
				$nin: [...socialProfile.blocked_users, ...socialProfile.muted_users]
			},
			...(cursor?.post ? { 
			$or: [
				{ createdAt: { $lt: new Date(cursor.post.createdAt) } },
				{ 
					createdAt: new Date(cursor.post.createdAt),
					_id: { $lt: new mongoose.Types.ObjectId(cursor.post.id) }
				}
			]
		} : {})
		};

		// Main content pipeline
		const [posts, rawReels, suggestedFriends] = await Promise.all([
		// Posts pipeline
		Posts.find(postQuery)
			.sort({ createdAt: -1, _id: -1 })
			.populate('user', 'user_name full_name profile_photo')
			.lean(),

		// Reels pipeline - MODIFIED: Include all reels except blocked users
		Reels.find({ 
			user: { 
				$nin: [
					...socialProfile.blocked_users,
					...socialProfile.muted_users
				]
			}
		})
		.sort({ createdAt: -1 })
		.limit(10) // Increased from 6 to ensure we have reels
		.populate('user', 'user_name full_name profile_photo')
		.lean(),

		// Friends pipeline (non-followed, non-blocked)
		User.aggregate([
			{
			$match: {
				_id: {
				$nin: [
					userId,
					...socialProfile.following.map(f => f._id),
					...socialProfile.blocked_users
				]
				}
			}
			},
			{ $sample: { size: 5 } },
			{ 
			$project: { 
				_id: 1, 
				user_name: 1, 
				full_name: 1, 
				profile_photo: 1 
			} 
			}
		])
		]);

		// Process reels to match your schema structure
		const reels = await Promise.all(rawReels.map(async reel => {
		const commentCount = await Comments.countDocuments({ reel: reel._id });
		
		return {
				_id: reel._id,
				user: {
				_id: reel.user._id,
				user_name: reel.user.user_name,
				full_name: reel.user.full_name,
				profile_photo: reel.user.profile_photo
				},
				caption: reel.caption,
				media: {
				url: reel.media.url,
				thumbnail: reel.media.thumbnail || ''
				},
				location: reel.location || '',
				views: reel.views || 0,
				createdAt: reel.createdAt,
				likesCount: reel.likes ? reel.likes.length : 0,
				commentsCount: commentCount,
				isLiked: reel.likes ? reel.likes.map(String).includes(String(userId)) : false
			};
		}));

		// Process posts to add counts and isLiked flag
		const processedPosts = await Promise.all(posts.map(async post => {
			const commentCount = await Comments.countDocuments({ post: post._id });
		
			return {
				...post,
				hasMultiple: post.media?.length > 1,
				likesCount: post.likes ? post.likes.length : 0, 
				commentsCount: commentCount,
				isLiked: post.likes ? post.likes.map(String).includes(String(userId)) : false,
				likes: undefined  // Remove the likes array to keep response smaller
			};
		}));

		// NEW: Guarantee reels are included in feed
		// If no reels found from query, get trending/popular reels as fallback
		if (reels.length === 0) {
			const trendingReels = await Reels.find({
				user: { $nin: [...socialProfile.blocked_users, ...socialProfile.muted_users] }
			})
			.sort({ views: -1 })
			.limit(6)
			.populate('user', 'user_name full_name profile_photo')
			.lean();

			// Process trending reels
			if (trendingReels.length > 0) {
					const processedTrendingReels = await Promise.all(trendingReels.map(async reel => {
						const commentCount = await Comments.countDocuments({ reel: reel._id });
					
						return {
							_id: reel._id,
							user: {
							_id: reel.user._id,
							user_name: reel.user.user_name,
							full_name: reel.user.full_name,
							profile_photo: reel.user.profile_photo
							},
							caption: reel.caption,
							media: {
							url: reel.media.url,
							thumbnail: reel.media.thumbnail || ''
							},
							location: reel.location || '',
							views: reel.views || 0,
							createdAt: reel.createdAt,
							likesCount: reel.likes ? reel.likes.length : 0,
							commentsCount: commentCount,
							isLiked: reel.likes ? reel.likes.map(String).includes(String(userId)) : false
						};
					}));
				
				// Use trending reels as fallback
				reels.push(...processedTrendingReels);
			}
		}

		// MODIFIED feed construction logic to ensure reels are included
		const feed = [];
		
		// Always include reels in the feed (position 4)
		const targetFeedStructure = [
			'post', 'post', 'post',
			'reel_collection',
			'post', 'post', 'post',
			'friend_suggestions',
			'post', 'post', 'post', 'post'
		];
		
		// Fill in the feed based on target structure
		for (let i = 0; i < targetFeedStructure.length && feed.length < limit; i++) {
		const itemType = targetFeedStructure[i];
		
			if (itemType === 'post') {
				// Add a post if available
				if (processedPosts.length > 0) {
				feed.push({ type: 'post', post: processedPosts.shift() });
				}
			} 
			else if (itemType === 'reel_collection' && reels.length > 0) {
				// Always add reels when we reach this position
				feed.push({ type: 'reel_collection', reels: reels });
			}
			else if (itemType === 'friend_suggestions' && suggestedFriends.length > 0) {
				feed.push({ 
				type: 'friend_suggestions', 
				friends_suggestion: suggestedFriends.map(f => ({
					_id: f._id,
					user_name: f.user_name,
					full_name: f.full_name,
					profile_photo: f.profile_photo
				}))
				});
			}
		}

		// Fill remaining slots with popular posts
		if (feed.length < limit) {
			const remaining = limit - feed.length;
			const popularPosts = await Posts.find({
				user: { $nin: [...socialProfile.blocked_users, ...socialProfile.muted_users] }
			})
				.sort({ likesCount: -1 })
				.limit(remaining)
				.populate('user', 'user_name full_name profile_photo')
				.lean();
				
			// Process popular posts too
			const processedPopularPosts = await Promise.all(popularPosts.map(async post => {
				const commentCount = await Comments.countDocuments({ post: post._id });
				
				return {
					...post,
					hasMultiple: post.media?.length > 1,
					likesCount: post.likes ? post.likes.length : 0,
					commentsCount: commentCount,
					isLiked: post.likes ? post.likes.map(String).includes(String(userId)) : false,
					likes: undefined
				};
			}));
			
			feed.push(...processedPopularPosts.map(p => ({ type: 'post', post: p })));
		}

		// Generate next cursor
		const lastPost = processedPosts[0]; // First unused post becomes cursor for next page
		const nextCursor = lastPost 
			? Buffer.from(JSON.stringify({
				post: {
					id: lastPost._id,
					createdAt: lastPost.createdAt
				}
				})).toString('base64')
			: null;

		return res.status(200).json({
			code: 200,
			status: true,
			data: {
				feed: feed.slice(0, limit),
				pagination: { nextCursor }
			}
    });

  } catch (error) {
		console.error("Home feed error:", error);
		return res.status(500).json({
		code: 500,
		status: false,
		message: "Feed generation failed",
		error: error.message
    });
  }
};

export {completeRegistrationUser, userLogin, updateUserProfile, searchUsers, userProfileView, userFollow, userUnfollow, getFollowersList, getFollowingList, getHomeFeed};