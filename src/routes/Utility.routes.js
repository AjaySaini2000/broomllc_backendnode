import multer from "multer";
import Auth from "../middleware/auth.middleware.js";
import express from "express";
import { createUtilityServiceItem, deleteUtilityServiceItem, getAllUtilityServiceItems, getServicesByCategory, getUtilityServiceItemById, updateUtilityServiceItem } from "../controller/UtilityServiceItems.controller.js";
import { createCategory, deleteCategory, getAllCategories, getCategoryById, updateCategory } from "../controller/UtilityServiceCateg.controller.js";
import { createUtilityService, deleteUserUtilityService, getUtilityServiceById, getUtilityServicesByCategory, getUtilityServicesByUser, getUtilityServicesIndividually, updateUserUtilityService } from "../controller/UtilityService.controller.js";


const router = express.Router();


//--------------------------- configuring multer files for icons -------------------------------------------

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, 'uploads/utility'); // Folder where utility icons will be stored
    },
    filename: (req, file, cb) => {
      const ext = file.originalname.split('.').pop();
      cb(null, `${file.fieldname}-${Date.now()}.${ext}`);
    }
});

const utilityIconUpload = multer({storage});


// ---------------------------------------------------------------------------------------------------------


// -------------------------- Utility Service Category Routes -----------------
router.post('/create-category',Auth, utilityIconUpload.single('icon'), createCategory);
router.get('/get-all-categories', Auth, getAllCategories);
router.get('/get-category/:id', Auth, getCategoryById);
router.put('/edit-category/:id', Auth, utilityIconUpload.single('icon'), updateCategory);
router.delete('/delete-category/:id', Auth, deleteCategory);


// -------------------------- Utility Service Item Routes -----------------
router.post('/create-item', Auth, createUtilityServiceItem);
router.get('/get-all-items', Auth, getAllUtilityServiceItems);
router.get('/get-item/:id', Auth, getUtilityServiceItemById);
router.put('/edit-item/:id', Auth, updateUtilityServiceItem);
router.delete('/delete-item/:id', Auth, deleteUtilityServiceItem);
router.get('/get-services-by-category/:categoryId', Auth, getServicesByCategory);


//-------------------------- Utility Services Routes -----------------
router.post('/create-utility-service', Auth, utilityIconUpload.array('serviceImages', 6), createUtilityService);
router.get('/utility-services-by-user', Auth, getUtilityServicesByUser);
router.get('/get-utility-service/:id', Auth, getUtilityServiceById);
router.put('/edit-utility-service/:id', Auth, utilityIconUpload.array('serviceImages', 6), updateUserUtilityService);
router.delete('/delete-utility-service/:id', Auth, deleteUserUtilityService);

router.get('/utility-services-by-category/:categoryId', Auth, getUtilityServicesByCategory);
router.get('/utility-services-individually/:id', Auth, getUtilityServicesIndividually);

export default router;