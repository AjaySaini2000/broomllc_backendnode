import UtilityServiceCategory from "../model/UtilityServiceCategories.models.js";
import path from "path";
import fs from 'fs/promises';
import ROLE from "../model/User.models.js";






const createCategory = async (req, res) => {
    try {

        // only admins (roles 9 or 8) can create categories
        if (req.user.role !== ROLE.SUPERADMIN && req.user.role !== ROLE.ADMIN) {
            return res.status(403).json({
            code: 403,
            status: false,
            message: "You are not authorized to create categories",
            });
        }

        const {name, description, parentCategoryId } = req.body;
        let icon = '';

        if (req.file) {
            icon = req.file.path.replace(/\\/g, "/");
        }

        let isParent = true;

        let newCategory = new UtilityServiceCategory({
            name,
            description,
            icon,
            isParent,
        });

        // If parentCategoryId is provided , make it a subcategory
        if (parentCategoryId) {
            isParent = false;
            newCategory.isParent = isParent;

            // Save new subcategory first
            const savedSubcategory = await newCategory.save();

            // Push subcategory into parent
            await UtilityServiceCategory.findByIdAndUpdate(parentCategoryId, {
                $push: { subcategories: savedSubcategory._id }
            });

            return res.status(201).json({
                code: 201,
                status: true,
                message: "Subcategory created successfully",
            });

        } else {
            // Save new parent category
            const savedCategory = await newCategory.save();
            return res.status(201).json({
                code: 201,
                status: true,
                message: "Category created successfully",
            });
        }

        
    } catch (error) {
        console.error("Error creating category:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};

const getAllCategories = async (req, res) => {
    try {
        const categories = await UtilityServiceCategory.find({ isActive: true, isParent: true })
            .populate('subcategories', 'name icon description isParent isActive')
            .lean();

        if (!categories || categories.length === 0) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "No categories found"
            });
        }

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Categories fetched successfully",
            data: categories
        });
        
    } catch (error) {
        console.error("Error fetching categories:", error);
        return res.status(500).json({ 
            message: "Internal server error"
        });
    }
};

const getCategoryById = async (req, res) => {
    try {
        const { id } = req.params;

        const category = await UtilityServiceCategory.findById(id)
            .populate('subcategories', 'name icon')
            .lean();

        if (!category) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Category not found"
            });
        }

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Category fetched successfully",
            data: category
        });
        
    } catch (error) {
        console.error("Error fetching category:", error);
        return res.status(500).json({ 
            message: "Internal server error"
        });
    }
};

const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, isActive } = req.body;
        let icon = '';

        if (req.file) {
            icon = req.file.path.replace(/\\/g, "/");
        }

        // Check if category exists
        const category = await UtilityServiceCategory.findById(id);
        if (!category) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Category not found"
            });
        }

        // Update category details
        category.name = name || category.name;
        category.description = description || category.description;
        if (icon) {
            category.icon = icon;
        }
        category.isActive = isActive !== undefined ? isActive : category.isActive;
        

        const updatedCategory = await category.save();

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Category updated successfully",
            data: updatedCategory
        });
        
    } catch (error) {
        console.error("Error updating category:", error);
        return res.status(500).json({ 
            message: "Internal server error"
        });
    }
};

const deleteCategory = async (req, res) => {
    try {

        const { id } = req.params;

        // Check if category exists
        const category = await UtilityServiceCategory.findById(id);
        if (!category) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Category not found"
            });
        }

        if (category.icon) {
            const oldFilePath = path.resolve(category.icon);
            try {
                await fs.promises.access(oldFilePath);
                await fs.promises.unlink(oldFilePath);
            } catch (fileError) {
                // File might not exist or deletion may fail — log and proceed
                console.warn("Could not delete image file:", fileError.message);
            }
        }

        // Delete the category
        await UtilityServiceCategory.findByIdAndDelete(id);

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Category deleted successfully"
        });
        
    } catch (error) {
        console.error("Error deleting category:", error);
        return res.status(500).json({ 
            message: "Internal server error"
        });
    }
};

export {createCategory, getAllCategories, getCategoryById, updateCategory, deleteCategory};