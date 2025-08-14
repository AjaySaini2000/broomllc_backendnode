import UtilityServiceCategories from '../model/UtilityServiceCategories.models.js';
import UtilityServiceItem from '../model/UtilityServicesItems.models.js';


const createUtilityServiceItem = async (req, res) => {
    try {
        const { name, category } = req.body;

        // Check if the category exists
        const checkCategory = await UtilityServiceCategories.findById(category);

        if (!checkCategory) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Category not found"
            });
        }

        // Create new utility service item
        const newItem = new UtilityServiceItem({
            name,
            category
        });

        // Save the item to the database
        const savedItem = await newItem.save();

        return res.status(201).json({
            code: 201,
            status: true,
            message: "Utility service item created successfully",
        });
    } catch (error) {
        console.error("Error creating utility service item:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Internal server error"
        });
    }
};

const getAllUtilityServiceItems = async (req, res) => {
    try {
        const items = await UtilityServiceItem.find().populate('category', 'name icon').lean();

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Utility service items retrieved successfully",
            data: items
        });
    } catch (error) {
        console.error("Error retrieving utility service items:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Internal server error"
        });
    }
};

const getUtilityServiceItemById = async (req, res) => {
    try {
        const { id } = req.params;

        const item = await UtilityServiceItem.findById(id).populate('category', 'name icon').lean();

        if (!item) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Utility service item not found"
            });
        }

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Utility service item retrieved successfully",
            data: item
        });
    } catch (error) {
        console.error("Error retrieving utility service item:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Internal server error"
        });
    }
};

const updateUtilityServiceItem = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, category } = req.body;

        // Check if the item exists
        const item = await UtilityServiceItem.findById(id);
        if (!item) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Utility service item not found"
            });
        }

        // Update the item
        item.name = name || item.name;
        item.category = category || item.category;

        const updatedItem = await item.save();

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Utility service item updated successfully",
        });
    } catch (error) {
        console.error("Error updating utility service item:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Internal server error"
        });
    }
};

const deleteUtilityServiceItem = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if the item exists
        const item = await UtilityServiceItem.findById(id);
        if (!item) {
            return res.status(404).json({
                code: 404,
                status: false,
                message: "Utility service item not found"
            });
        }

        // Delete the item
        await UtilityServiceItem.findByIdAndDelete(id);

        return res.status(200).json({
            code: 200,
            status: true,
            message: "Utility service item deleted successfully"
        });
    } catch (error) {
        console.error("Error deleting utility service item:", error);
        return res.status(500).json({
            code: 500,
            status: false,
            message: "Internal server error"
        });
    }
};

const getServicesByCategory = async (req, res) => {
    try {
        const items = await UtilityServiceItem.find({ 
            category: req.params.categoryId,
            isActive: true
        });
        res.status(200).json({
            success: true,
            data: items
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

export {createUtilityServiceItem, getAllUtilityServiceItems, getUtilityServiceItemById, updateUtilityServiceItem, deleteUtilityServiceItem, getServicesByCategory};