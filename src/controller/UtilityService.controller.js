import UtilityService from "../model/UtilityService.models.js";
import UtilityServiceCategory from "../model/UtilityServiceCategories.models.js";
import User from "../model/User.models.js";
import mongoose from "mongoose";

const createUtilityService = async (req, res) => {
    try {
        const {
            name,
            email,
            contactNumber,
            address,
            latitude,
            longitude,
            description,
            pricePerHour,
            availability,
            licenseNumber,
            yearsOfExperience,
            category,
            servicesOffered,
            isEmergencyServiceAvailable,
            EmergencyServiceRate
        } = req.body;

        // Check category validity
        const validCategory = await UtilityServiceCategory.findById(category);
        if (!validCategory) {
            return res.status(400).json({
                status: false,
                message: 'Invalid category ID'
            });
        }

        let serviceImages = [];
        if (req.files) {
            serviceImages = req.files.map(file => file.path.replace(/\\/g, "/"));
        }

        const provider = req.user.id;

        //if provider then update the flag in the user model for isServiceProvider
        await User.findByIdAndUpdate(provider, { isServiceProvider: true });

        const utilityService = new UtilityService({
            name,
            email,
            contactNumber,
            address,
            latitude,
            longitude,
            description,
            pricePerHour,
            availability,
            serviceImages,
            licenseNumber,
            yearsOfExperience,
            category,
            servicesOffered,
            isEmergencyServiceAvailable,
            EmergencyServiceRate,
            provider
        });

        await utilityService.save();

        res.status(201).json({
            status: true,
            message: 'Utility service created successfully',
            data: utilityService
        });
    } catch (err) {
        console.error('Create Utility Service Error:', err);
        res.status(500).json({ status: false, message: 'Internal server error' });
    }
};

const getUtilityServicesByUser = async (req, res) => {
    try {

        const userId = req.user.id;

        // Fetch utility services created by the user
        const utilityServices = await UtilityService.find({ provider: userId })
            .populate('category', 'name description icon')
            .populate('servicesOffered', 'name description icon');

        if (!utilityServices || utilityServices.length === 0) {
            return res.status(404).json({
                status: false,
                message: 'No utility services found for this user'
            });
        }

        res.status(200).json({
            status: true,
            message: 'Utility services retrieved successfully',
            data: utilityServices
        });
        
    } catch (error) {
        console.error('Get Utility Services by User Error:', error);
        res.status(500).json({ status: false, message: 'Internal server error' });
    }
};

const getUtilityServiceById = async (req, res) => {
    try {
        const serviceId = req.params.id;

        // Fetch utility service by ID
        const utilityService = await UtilityService.findById(serviceId)
            .populate('category', 'name description icon')
            .populate('servicesOffered', 'name description icon');

        if (!utilityService) {
            return res.status(404).json({
                status: false,
                message: 'Utility service not found'
            });
        }

        res.status(200).json({
            status: true,
            message: 'Utility service retrieved successfully',
            data: utilityService
        });
    } catch (error) {
        console.error('Get Utility Service by ID Error:', error);
        res.status(500).json({ status: false, message: 'Internal server error' });
    }
};

const updateUserUtilityService = async (req, res) => {
    try {
        const serviceId = req.params.id;
        const userId = req.user.id;

        // Fetch utility service by ID
        const utilityService = await UtilityService.findOne({ _id: serviceId, provider: userId });

        if (!utilityService) {
            return res.status(404).json({
                status: false,
                message: 'Utility service not found'
            });
        }

        // Update fields
        Object.assign(utilityService, req.body);
        await utilityService.save();

        res.status(200).json({
            status: true,
            message: 'Utility service updated successfully',
            data: utilityService
        });
    } catch (error) {
        console.error('Update User Utility Service Error:', error);
        res.status(500).json({ status: false, message: 'Internal server error' });
    }
};

const deleteUserUtilityService = async (req, res) => {
    try {
        const serviceId = req.params.id;
        const userId = req.user.id;

        // Fetch utility service by ID
        const utilityService = await UtilityService.findOne({ _id: serviceId, provider: userId });

        if (!utilityService) {
            return res.status(404).json({
                status: false,
                message: 'Utility service not found'
            });
        }

        // Delete the utility service
        await UtilityService.findByIdAndDelete(serviceId);

        res.status(200).json({
            status: true,
            message: 'Utility service deleted successfully'
        });
    } catch (error) {
        console.error('Delete User Utility Service Error:', error);
        res.status(500).json({ status: false, message: 'Internal server error' });
    }
};

const getUtilityServicesByCategory = async (req, res) => {
    try {

        const categoryId = req.params.categoryId;

        if (!mongoose.Types.ObjectId.isValid(categoryId)) {
            return res.status(400).json({ message: "Invalid category ID" });
        }

        // Fetch utility services by category
        const utilityServices = await UtilityService.find({ category: categoryId })
        .populate('servicesOffered', 'name')
        .populate('provider', 'full_name profile_photo');

        if (!utilityServices) {
            return res.status(404).json({
                status: false,
                message: 'No utility services found for this category'
            });
        }

        res.status(200).json({
            status: true,
            message: 'Utility services retrieved successfully',
            data: utilityServices
        });

    } catch (error) {
        console.error('Get Utility Services by Category Error:', error);
        res.status(500).json({ 
            status: false, 
            message: 'Internal server error' 
        });
    }
};

const getUtilityServicesIndividually = async (req, res) => {
    try {
        const serviceId = req.params.id;

        // Fetch utility service by ID
        const utilityService = await UtilityService.findById(serviceId)
            .populate('category', 'name description icon')
            .populate('servicesOffered', 'name description icon')
            .populate('provider', 'full_name profile_photo');

        if (!utilityService) {
            return res.status(404).json({
                status: false,
                message: 'Utility service not found'
            });
        }

        res.status(200).json({
            status: true,
            message: 'Utility service retrieved successfully',
            data: utilityService
        });
    } catch (error) {
        console.error('Get Utility Services Individually Error:', error);
        res.status(500).json({ 
            status: false, 
            message: 'Internal server error' 
        });
    }
};

export {createUtilityService, getUtilityServicesByUser, getUtilityServiceById, updateUserUtilityService, deleteUserUtilityService, getUtilityServicesByCategory, getUtilityServicesIndividually};