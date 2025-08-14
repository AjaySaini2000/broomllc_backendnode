import ListingCategory from "../model/MarketPlaceCategories.models.js";
import path from "path";
import fs from 'fs/promises';
import ROLE from "../model/User.models.js";

const createListingCategory = async (req, res) => {
    try {

        // only admins (roles 9 or 8) can create categories
        if (req.user.role !== ROLE.SUPERADMIN && req.user.role !== ROLE.ADMIN) {
            return res.status(403).json({
            code: 403,
            status: false,
            message: "You are not authorized to create categories",
            });
        }

        const { name, parentCategory } = req.body;

        if (!name) {
            return res.status(400).json({
                code:400,
                status:false,
                message:"Category name is required"
            })
        }

        // if name alredy exists , return error
        const existingCategory = await ListingCategory.find({name}).lean();
        if (existingCategory.length > 0) {
            return res.status(400).json({
                code: 400,
                status: false,
                message: "Category name already exists",
            });
        }
        
        let imagePath = req.body.image || null;

        // if multer put a file in req.file, override it:
        if (req.file) {
            imagePath = req.file.path.replace(/\\/g, "/");
        }

        const newCategory = new ListingCategory({
            name,
            image: imagePath,
            parentCategory: parentCategory || null,
        });

        await newCategory.save();

        return res.status(201).json({
            code: 201,
            status: true,
            message: "Category created successfully",
        });
    } catch (error) {
        console.error("createListingCategory:", error);
        return res.status(500).json({
        code: 500,
        status: false,
        message: "Error creating category",
        error: error.message,
        });
    }
};

const getRootCategories = async (req, res) => {
    try {
        const rootCategories = await ListingCategory.find({ parentCategory: null }).sort("name")
        .lean();

        if (!rootCategories || rootCategories.length === 0) {
            return res.status(404).json({
                code:404,
                status:false,
                message:"No Parent Categories Found"
            })
        };

        res.status(200).json({
            code: 200,
            status: true,
            message: "Root categories fetched successfully",
            data: rootCategories,
        });
    } catch (error) {
        console.error("Error fetching root categories:", error);
        res.status(500).json({
            code: 500,
            status: false,
            message: "Error fetching root categories",
            error: error.message,
        });
    }
};

const getAllCategories = async (req, res) => {
    try {

        const categories = await ListingCategory.find({ parentCategory: null }).lean();

        if (!categories || categories.length === 0) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "No categories found",
                data : []
            });
        }

        const categoriesWithChildren = await Promise.all(
            categories.map(async (category) => {
                const children = await ListingCategory.find({ parentCategory: category._id }).lean();
                return {
                    ...category,
                    subCategories: children || [],
                };
            })
        );

        return res.status(200).json({
            code: 200,
            status: true,
            message: "All categories fetched successfully",
            data: categoriesWithChildren,
        });

    } catch (error) {
        console.error("Error fetching all categories:", error);
        res.status(500).json({
            code: 500,
            status: false,
            message: "Error fetching all categories",
            error: error.message,
        });
    }
};

const getCategoryById = async (req, res) => {
    try {
        const { id } = req.params;

        const category = await ListingCategory.findById(id).lean();
        if (!category) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Category not found",
            });
        }

        const children = await ListingCategory.find({ parentCategory: id }).lean();
        return res.status(200).json({
            code: 200,
            status: true,
            message: "Category fetched successfully",
            data: {
                ...category,
                subcategory: children || [],
            },
        });
    }
    catch (error) {
        console.error("Error fetching category by ID:", error);
        res.status(500).json({
            code: 500,
            status: false,
            message: "Error fetching category by ID",
            error: error.message,
        });
    }
}

const updateCategory = async (req, res) => {
    try {

        // only admins (roles 9 or 8) can create categories
        if (req.user.role !== ROLE.SUPERADMIN && req.user.role !== ROLE.ADMIN) {
            return res.status(403).json({
            code: 403,
            status: false,
            message: "You are not authorized to create categories",
            });
        }
        
        const { id } = req.params;
        const { name, parentCategory } = req.body;


        // if name alredy exists , return error
        const existingCategory = await ListingCategory.find({name}).lean();
        if (existingCategory.length > 0) {
            return res.status(400).json({
                code: 400,
                status: false,
                message: "Category name already exists",
            });
        }
        
        let imagePath = req.body.image || existingCategory.image;

        // if multer put a file in req.file, override it:
        if (req.file) {
            imagePath = req.file.path.replace(/\\/g, "/");
        } else {
            imagePath = existingCategory.image || null; 
        }

        const updatedCategory = await ListingCategory.findByIdAndUpdate(
            id,
            { name: name || existingCategory.name, image: imagePath, parentCategory : parentCategory || existingCategory.parentCategory },
            { new: true }
        ).lean();

        if (!updatedCategory) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Category not found",
            });
        }

        res.status(200).json({
            code: 200,
            status: true,
            message: "Category updated successfully",
            data: updatedCategory,
        });
    } catch (error) {
        console.error("Error updating category:", error);
        res.status(500).json({
            code: 500,
            status: false,
            message: "Error updating category",
            error: error.message,
        });
    }
};

const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        const deletedCategory = await ListingCategory.findById(id).lean();

        if (!deletedCategory) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Category not found",
            });
        }

        // Extract the old file path from the image

        if (deletedCategory.image) {
            const oldFilePath = path.resolve(deletedCategory.image);
            try {
              await fs.promises.access(oldFilePath);
              await fs.promises.unlink(oldFilePath);
            } catch (fileError) {
              // File might not exist or deletion may fail — log and proceed
              console.warn("Could not delete image file:", fileError.message);
            }
          }

        await ListingCategory.findByIdAndDelete(id);

        res.status(200).json({
            code: 200,
            status: true,
            message: "Category deleted successfully",
        });
    } catch (error) {
        console.error("Error deleting category:", error);
        res.status(500).json({
            code: 500,
            status: false,
            message: "Error deleting category",
            error: error.message,
        });
    }
};

export {
    createListingCategory,
    getRootCategories,
    getAllCategories,
    getCategoryById,
    updateCategory,
    deleteCategory
};