import MarketplaceListing from "../model/MarketPlaceListing.models.js";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import SocialProfile from "../model/UserSocialProfile.models.js";

const createListing = async (req,res) => {
    try {

        const userId = req.user.id;
        const category = req.params.id;

        const {title, description, price, currency, condition, address, tags, latitude, longitude} = req.body;

        if (!title || !description || !price || !currency || !condition || !address || !category || latitude === undefined || longitude === undefined) {
            return res.status(400).json({
                code:400,
                status:false,
                message:"All fields are required",
            })
        }

        if (!req.files?.length) {
            return res.status(400).json({ 
                code:400, 
                status:false, 
                message:"At least one image required" 
            });
        }

        const images = req.files.map(f => f.path.replace(/\\/g, "/"));

        const listing = await MarketplaceListing.create({
            user : userId,
            title,
            description,
            price,
            currency,
            condition,
            address,
            latitude,
            longitude,
            category,
            images,
            tags: tags ? tags.split(",") : [],
        })

        return res.status(201).json({
            code:201,
            status:true,
            message:"Listing created successfully",
            data: listing,
        });
        
    } catch (error) {
        console.error("error while creating listing",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"Error creating listing",
        })
    }
};

const editListing = async (req,res) => {
    try {

        const userId = req.user.id;
        const id = req.params.id;

        const listing = await MarketplaceListing.findById(id);

        if (!listing) {
            return res.status(404).json({
                code:404,
                status:false,
                message:"Listing not found",
            })
        }

        if (listing.user.toString() !== userId) {
            return res.status(403).json({
                code:403,
                status:false,
                message:"You are not authorized to edit this listing",
            })
        }

        //update fields
        Object.assign(listing, req.body);

         // If new images, delete old ones and replace
        if (req.files?.length) {
            for (let old of listing.images) {
            fs.promises.unlink(path.resolve(old)).catch(()=>{});
            }
            listing.images = req.files.map(f => f.path.replace(/\\/g, "/"));
        }

        
        await listing.save();

        return res.status(200).json({
            code:200,
            status:true,
            message:"Listing updated successfully",
            data: listing,
        });

    } catch (error) {
        console.error("error while editing listing",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"Error editing listing",
        })
    }
};

const deleteListing = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;
    
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
            code: 400,
            status: false,
            message: "Invalid listing ID",
            });
        }
    
        const listing = await MarketplaceListing.findById(id).lean();
    
        if (!listing) {
            return res.status(404).json({
            code: 404,
            status: false,
            message: "Listing not found",
            });
        }
    
        if (String(listing.user) !== userId) {
            return res.status(403).json({
            code: 403,
            status: false,
            message: "Forbidden",
            });
        }
    
        // Remove images
        for (let img of listing.images) {
            try {
            await fs.promises.unlink(path.resolve(img));
            } catch (error) {
            console.error(`Error deleting image: ${error}`);
            }
        }
    
        await MarketplaceListing.deleteOne({ _id: id });
    
        return res.status(200).json({
            code: 200,
            status: true,
            message: "Listing deleted successfully",
        });
    } catch (error) {
        console.error("Error deleting listing:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Error deleting listing",
            error: error.message,
        });
    }
};

// public listing feed excluding user's listing
const getAllListings = async (req, res) => {
    try {

        const userId = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;

        // Fetch the current user's social profile to check following status
        const currentUserProfile = await SocialProfile.findOne({ user: userId }).lean();

        const totalListings = await MarketplaceListing.countDocuments({ user : { $ne: userId }, availability: "available" });
        const listings = await MarketplaceListing.find({ user : { $ne: userId }, availability: "available" }).sort({ createdAt: -1 }).skip(skip).populate("user", "full_name profile_photo").lean();

        const listingsWithFollowingStatus = listings.map(listing => {
            const isFollowing = currentUserProfile && currentUserProfile.following.some(followedId => 
                followedId.toString() === listing.user._id.toString()
            );
            return {
                ...listing,
                isFollowing
            };
        });
        
        return res.status(200).json({
            code: 200,
            status: true,
            message: "Listings fetched successfully",
            data: listingsWithFollowingStatus,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalListings / limit),
                totalListings: totalListings,
                hasNextPage: skip + listingsWithFollowingStatus.length < totalListings
            }
        });
        
    } catch (error) {
        console.error("Error fetching listings:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Error fetching listings",
            error: error.message,
        });
    }
};

// user's own listing posts
const userOwnListings = async (req, res) => {
    try {

        const userId = req.user.id;

        const listings = await MarketplaceListing.find({ user: userId }).sort({ createdAt: -1 }).lean();

        return res.status(200).json({
            code: 200,
            status: true,
            message: "User's listings fetched successfully",
            data: listings,
        });
    } catch (error) {
        console.error("Error fetching user's listings:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Error fetching user's listings",
            error: error.message,
        });
    }
};

const getListingById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        // Fetch the current user's social profile to check following status
        const currentUserProfile = await SocialProfile.findOne({ user: userId }).lean();

        const listing = await MarketplaceListing.find({ user: id}).populate("user", "full_name profile_photo").lean();
        
        if (!listing) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Listing not found",
            });
        }

        // Add isFollowing flag to the listing
        const isFollowing = currentUserProfile && currentUserProfile.following.includes(listing.user._id);
        const listingWithFollowingStatus = {
            ...listing,
            isFollowing
        };

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Listing fetched successfully",
            data: listingWithFollowingStatus,
        });
    } catch (error) {
        console.error("Error fetching listing by ID:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Error fetching listing by ID",
            error: error.message,
        });
    }
};

const filterlisting = async(req, res) => {
    try {

        const categoryId = req.params.id;

        const listing = await MarketplaceListing.find({ category: categoryId}).populate("user", "full_name profile_photo").lean()

        if (!listing) {
            return res.status(404).json({
                code: 404,
                status: false,
                message:"No listing found for this category"
            })
        }

        return res.status(200).json({
            code: 200,
            status:true,
            message:"Listing fetched successfully",
            data : listing
        });
        
    } catch (error) {
        console.error("Error while filtering listing",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"Error while filtering listing",
            error:error.message
        })
    }
}


export {createListing, editListing, deleteListing, getAllListings, userOwnListings, getListingById, filterlisting};