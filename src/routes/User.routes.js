import express from 'express';
import multer from 'multer';
import {completeRegistrationUser,  getFollowersList,  getFollowingList,  getHomeFeed,  searchUsers,  updateUserProfile, userFollow, userLogin, userProfileView, userUnfollow } from '../controller/User.controller.js';
import Auth, { updateLastActive } from '../middleware/auth.middleware.js';
import { createPost, deletePosts, getPostLikes, getUserPosts, postLikes, postUnlike } from '../controller/Posts.controller.js';
import { createStory, deleteStory, getOwnStory, getUserFollowerStories } from '../controller/Story.controller.js';
import { createComment, deleteComment, editComment, getAllComments, replyComment } from '../controller/Comments.controller.js';
import { commentOnReel, createReel, deleteCommentOnReel, deleteReel, feedReel, getAllCommentsOnReel, getUserReels, likeListReel, likeReel, replyCommentOnReel, unlikeReel, viewReel } from '../controller/Reels.controller.js';

const router = express.Router();

//----------------------------- configuring multer files for user profile -------------------------------------------

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, 'uploads/user_profile'); // Folder where profile photos will be stored
    },
    filename: (req, file, cb) => {
      const ext = file.originalname.split('.').pop();
      cb(null, `${file.fieldname}-${Date.now()}.${ext}`);
    }
});

const userProfileUpload = multer({storage});

// -----------------------------------------------USER POSTs MULTER---------------------------------------------------

const postStorage = multer.diskStorage({
	destination: (req, file, cb) => {
		cb(null, 'uploads/posts'); // Folder where user posts will be stored
	},
	filename: (req, file, cb) => {
		const ext = file.originalname.split('.').pop();
		cb(null, `${file.fieldname}-${Date.now()}.${ext}`);
	}
});

const Posts= multer({storage: postStorage});




// -----------------------------------------------USER POSTs MULTER---------------------------------------------------

const storyStorage = multer.diskStorage({
	destination: (req, file, cb) => {
		cb(null, 'uploads/story'); // Folder where user story will be stored
	},
	filename: (req, file, cb) => {
		const ext = file.originalname.split('.').pop();
		cb(null, `${file.fieldname}-${Date.now()}.${ext}`);
	}
});

const Story = multer({storage: storyStorage});



// -----------------------------------------------USER Reels MULTER---------------------------------------------------

const reelsStorage = multer.diskStorage({
	destination: (req, file, cb) => {
		cb(null, 'uploads/reel'); // Folder where user reels will be stored
	},
	filename: (req, file, cb) => {
		const ext = file.originalname.split('.').pop();
		cb(null, `${file.fieldname}-${Date.now()}.${ext}`);
	}
});

const Reels = multer({storage: reelsStorage});




// -----------------------------------------------USER-ROUTES--------------------------------------------------

router.post('/register_user',userProfileUpload.single('profile_photo'),completeRegistrationUser);
router.post('/login_user', updateLastActive, userLogin);
router.patch('/update_user_profile',userProfileUpload.single('profile_photo'), Auth, updateUserProfile);

router.get('/search', Auth, searchUsers);
router.get('/profile_detail/:id?',Auth,userProfileView);


router.get('/home-feed',Auth, updateLastActive, getHomeFeed);

// -----------------------------------------------USER -POSTS- ROUTES-----------------------------------------------

router.post('/create_post',Posts.array('media'), Auth, createPost);
router.get('/user_posts/:id?', Auth, getUserPosts);
router.delete('/user_post_delete/:id', Auth, deletePosts);

router.post('/like-post/:id', Auth, postLikes);
router.delete('/unlike-post/:id', Auth, postUnlike);
router.get('/post-likes-list/:id', Auth, getPostLikes);

router.post('/post-comment/:id', Auth, createComment);
router.put('/edit-comment/:id', Auth, editComment);
router.post('/reply-comment/:id', Auth, replyComment);
router.post('/get-comments/:id', Auth, getAllComments);
router.delete('/delete-comment/:id', Auth, deleteComment);

// -----------------------------------------------USER - STORY - ROUTES-----------------------------------------------

router.post('/create-story', Story.single('media'), Auth, createStory);
router.get('/user-own-story',Auth, getOwnStory);
router.get('/user-following-stories', Auth, getUserFollowerStories);
router.delete('/story-delete/:id',Auth,deleteStory);


// ---------------------------------------- follow & unfollow -------------------------------------------------------

router.post('/follow_user/:id', Auth, userFollow);
router.delete('/unfollow_user/:id', Auth, userUnfollow);
router.get('/follower-list/:id?', Auth, getFollowersList);
router.get('/following-list/:id?', Auth, getFollowingList);


// ---------------------------------------- Reels -------------------------------------------------------------------
router.get('/feed-reels', Auth, updateLastActive, feedReel);

router.post('/create-reel',Reels.single('media'), Auth, createReel);
router.get('/get-user-reels/:id?', Auth, getUserReels);
router.delete('/delete-reel/:id', Auth, deleteReel);

router.post('/reel-view/:id', Auth, viewReel);
router.post('/like-reel/:id', Auth, likeReel);
router.get('/list-likes-reel/:id', Auth, likeListReel);
router.delete('/unlike-reel/:id', Auth, unlikeReel);

router.post('/post-reel-comment/:id', Auth, commentOnReel);
router.post('/reply-reel-comment/:id', Auth, replyCommentOnReel);
router.get('/get-reel-comments/:id', Auth, getAllCommentsOnReel);
router.delete('/delete-reel-comment/:id', Auth, deleteCommentOnReel);




export default router;