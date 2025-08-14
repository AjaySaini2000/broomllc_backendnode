// models/index.js
import mongoose from "mongoose";
import { userSchema } from "";
import { postSchema } from "";
import { socialProfileSchema } from "";

// Check if model already exists before defining
const User = mongoose.models.User || mongoose.model("User", userSchema);
const Posts = mongoose.models.Posts || mongoose.model("Posts", postSchema);
const SocialProfile = mongoose.models.SocialProfile || mongoose.model("SocialProfile", socialProfileSchema);

export { User, Posts, SocialProfile };