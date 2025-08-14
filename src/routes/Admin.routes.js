import express from 'express';
import multer from 'multer';
import { adminProfileEdit, adminProfile, createSuperAdmin, createAdmin, loginAdmin, allRegisteredUsersList, updateStatusOfUsers, adminsList, reelList } from '../controller/Admin.controller.js';
import Auth, { verifyAdmin } from '../middleware/auth.middleware.js';

const router = express.Router();


const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, 'uploads/admin_profile'); // Folder where admin profile photos will be stored
    },
    filename: (req, file, cb) => {
      const ext = file.originalname.split('.').pop();
      cb(null, `${file.fieldname}-${Date.now()}.${ext}`);
    }
});

const adminPhoto = multer({storage});


// -------------------------- admin template routes -----------------

router.post('/create/super-admin', createSuperAdmin);
router.post('/create-admin', Auth, adminPhoto.single('profile_photo'), createAdmin);
router.post('/backend/login', loginAdmin);
router.put('/edit-profile', Auth, adminPhoto.single('profile_photo'), adminProfileEdit);
router.get('/get-admin/profile', Auth, adminProfile);
router.get('/all-admins', adminsList);


// -------------------------- user list -----------------
router.get('/get-all-users', Auth, allRegisteredUsersList);
router.patch('/update-users-status/:id', Auth, updateStatusOfUsers);

router.get('/get-all-reels', reelList);



export default router;