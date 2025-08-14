import User from "../model/User.models.js";
import Reels from "../model/Reels.models.js";

import { ROLE } from "../model/User.models.js";
import bcrypt from "bcrypt";
import fs from "fs";
import jwt  from "jsonwebtoken";




const createSuperAdmin = async(req,res) => {
    try {

        //check if a superadmin is already created
        const existingSuperAdmin = await User.findOne({roles: ROLE.SUPERADMIN});

        if (existingSuperAdmin) {
            return res.status(403).json({
                code:403,
                status:false,
                message:"Super Admin alredy exists, cannot create multiple superadmin"
            });
        };

        // Create the superadmin
        const { email, full_name, contact_no, password } = req.body;
        
        // Validate required fields
        if (!email || !full_name || !contact_no || !password) {
        return res.status(400).json({
            success: false,
            message: 'All fields are required'
        });
        }

        // Create new superadmin user
        const superadmin = new User({
            email,
            full_name,
            contact_no,
            password, // Will be hashed by pre-save middleware
            roles: ROLE.SUPERADMIN,
            user_name: email.split('@')[0] // Generate username from email or customize as needed
        });
        
        await superadmin.save();

        return res.status(201).json({
            code:201,
            status:true,
            message:"superAdmin created successfully"
        })
        
    } catch (error) {
        console.error("error while creating superadmin",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};

const adminsList = async(req,res) => {
try {
  const admins = await User.find({
    roles:ROLE.ADMIN
  }).select('-password -createdAt -updatedAt -__v -auth_providers -isSocialLogin -hasUtilityProfile -isServiceProvider -fcmTokens'); // Exclude sensitive fields
  console.log("admins",admins);

  return res.status(200).json({
			success: true,
			count: admins.length,
			data: admins
		  });
  
} catch (error) {
  return res.status(500).json({
			success: false,
			message: 'Error fetching admins',
			error: error.message
		  });
}
}

const createAdmin = async(req,res) => {
    try {

        const { email, full_name, contact_no, password } = req.body;
    
        // Validate required fields
        if (!email || !full_name || !contact_no || !password) {
        return res.status(400).json({
            success: false,
            message: 'All fields are required'
        });
        }

         // processing profile photo of user if provided
         let profile_photo = req.file ? req.file.path.replace(/\\/g, '/') : null ;
        
        // Check if email already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
        return res.status(409).json({
            success: false,
            message: 'User with this email already exists'
        });
        }
        
        // Create new admin user
        const admin = new User({
        email,
        full_name,
        contact_no,
        password, // Will be hashed by pre-save middleware
        profile_photo,
        roles: ROLE.ADMIN,
        user_name: email.split('@')[0] // Generate username from email
        });
        
        await admin.save();
        
        return res.status(201).json({
        success: true,
        message: 'Admin created successfully',
        });
        
    } catch (error) {
        console.error("error while creating admin",error);
        return res.status(500).json({
            code:500,
            status:false,
            message:"server side error",
            error:error.message
        });
    };
};

const loginAdmin = async(req,res) => {
    try {
        const { email, password } = req.body;
        
        // Find admin user
        const admin = await User.findOne({ 
			email, 
			roles: { $in: [ROLE.ADMIN, ROLE.SUPERADMIN] },
			account_status: 'active'
        });

        console.log("admin",admin);
        
        
        if (!admin) {
			return res.status(401).json({
				success: false,
				message: 'Invalid credentials'
			});
        }
        
        // Verify password (assuming you're using bcrypt)
        const isPasswordValid = await bcrypt.compare(password, admin.password);
        
        if (!isPasswordValid) {
			return res.status(401).json({
				success: false,
				message: 'Invalid credentials'
			});
        }
        
        // Generate JWT token
        const token = jwt.sign(
			{ id: admin._id, role: admin.roles, name: admin.full_name },
			process.env.JWT_SECRET_KEY,
			{ expiresIn: '1d' }
        );

         // ✅ Set token as HTTP-only cookie
		res.cookie('admin_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // only over HTTPS
            maxAge: 24 * 60 * 60 * 1000 // 1 day
		});
        
        return res.status(200).json({
            success: true,
            message: 'Login successful',
            token,
            user: {
            id: admin._id,
            email: admin.email,
            full_name: admin.full_name,
            role: admin.roles
            }
        });
    } catch (error) {
        console.error('Admin login error:', error);
        return res.status(500).json({
          success: false,
          message: 'Login failed',
          error: error.message
        });
    }
};

const adminProfile = async(req,res) => {
    try {
        const admin = await User.findById(req.user.id);
        
        if (!admin) {
          return res.status(404).json({
            success: false,
            message: 'Admin not found'
          });
        }
        
        return res.status(200).json({
            code:200,
            success: true,
            data: admin
        });
      } catch (error) {
        console.error("error while fetching admin profile",error);
        return res.status(500).json({
            success: false,
            message: 'Error fetching admin profile',
            error: error.message
        });
    }
};

const adminProfileEdit = async(req,res) => {
    try {
        const userId = req.user.id; // auth middleware sets req.user

        const {
          full_name,
          user_name,
          dob,
          gender,
          email,
        //   contact_no,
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
        // if (contact_no !== undefined) updatedData.contact_no = contact_no;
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

const allRegisteredUsersList = async(req,res) => {
	try {

		// Query for users that are not admins or superadmins
		const users = await User.find({
			roles: { $nin: [ROLE.ADMIN, ROLE.SUPERADMIN] }
		  }).select('-password');
      console.log("users",users);
      
		  
		  return res.status(200).json({
			success: true,
			count: users.length,
			data: users
		  });
		
		
	} catch (error) {
		console.error("error while showing list of registered users",error);
		return res.status(500).json({
			success: false,
			message: 'Error fetching users',
			error: error.message
		  });
	}
};

const updateStatusOfUsers = async(req,res) => {
	try {

		const userId = req.params.id;
		const {account_status} = req.body;

		// Validate the account status
		if (!['active', 'suspended', 'deactivated'].includes(account_status)) {
		return res.status(400).json({
			success: false,
			message: 'Invalid account status. Must be active, suspended, or deactivated.'
		});
		}

		// Find user and verify it's not an admin/superadmin
		const user = await User.findById(userId);
    
		if (!user) {
		  return res.status(404).json({
			success: false,
			message: 'User not found'
		  });
		}
		
		// Prevent changing status of admins/superadmins
		if ([ROLE.ADMIN, ROLE.SUPERADMIN].includes(user.roles)) {
		  return res.status(403).json({
			success: false,
			message: 'Cannot change status of admin users'
		  });
		}
		
		// Update user status
		user.account_status = account_status;
		await user.save();
		
		return res.status(200).json({
		  success: true,
		  message: `User status changed to ${account_status} successfully`,
		  data: {
			userId: user._id,
			email: user.email,
			account_status: user.account_status
		  }
		});
		
	} catch (error) {
		console.error("error while updating status of the user",error);
		return res.status(500).json({
			code:500,
			status:false,
			message:"error while updating status",
			error:error.message
		});
	}
};

const reelList = async(req,res) => {
try {


  const reelsData = await Reels.find().populate('user', 'profile_photo full_name') // Exclude sensitive fields
  console.log("reelsData",reelsData);

  return res.status(200).json({
			success: true,
			data: reelsData
		  });
  
} catch (error) {
  return res.status(500).json({
			success: false,
			message: 'Error fetching reels',
			error: error.message
		  });
}
}

export {createSuperAdmin, createAdmin, loginAdmin, adminProfile, adminProfileEdit, allRegisteredUsersList, updateStatusOfUsers, adminsList, reelList}