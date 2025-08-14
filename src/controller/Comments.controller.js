import Comments from "../model/Comments.models.js";

const createComment = async(req,res) => {
    try {
        const postId =  req.params.id;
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
            post : postId,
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

const editComment = async(req,res) => {
    try {

        const commentId = req.params.id;
        const userId = req.user.id;
        const {text} = req.body;

        if (!commentId || !text) {
            return res.status(400).json({
                code:400,
                status:false,
                message:"comment Id && text are required"
            });
        };

        // retrieve the comment
        const comment = await Comments.findById(commentId);
        if (!comment) {
          return res.status(404).json({
            code: 404,
            status: false,
            message: "Comment not found"
          });
        };

        // Check if the logged-in user is the owner of the comment
        if (String(comment.user) !== String(userId)) {
            return res.status(403).json({
            code: 403,
            status: false,
            message: "You are not authorized to edit this comment"
            });
        }
  
        // Update the comment text
        comment.text = text;
        await comment.save();
    
        return res.status(200).json({
            code: 200,
            status: true,
            message: "Comment updated successfully",
            data: comment
        });
        

        
    } catch (error) {
        console.error("error while editing error",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};

const replyComment = async(req,res) => {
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
            post :  parentComment.post,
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

const getAllComments = async(req,res) => {
    try {

        const postId = req.params.id;

        // fetching first parent comments first
        const comments = await Comments.find({post: postId, parentComment:null})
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

const deleteComment = async (req, res) => {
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

export {createComment, editComment, replyComment, getAllComments, deleteComment};