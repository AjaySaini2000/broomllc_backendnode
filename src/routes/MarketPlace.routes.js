import express from "express";
import multer from "multer";
import Auth from "../middleware/auth.middleware.js";
import { createListingCategory, deleteCategory, getAllCategories, getCategoryById, getRootCategories, updateCategory } from "../controller/MarketPlaceCategories.controller.js";
import { createListing, deleteListing, editListing, filterlisting, getAllListings, getListingById, userOwnListings } from "../controller/MarketPlaceListing.controller.js";


const router = express.Router();

//----------------------- configuring multer files for Marketplace ---------------------------------------

const marketPlaceStorage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, 'uploads/market_place'); // Folder where marketplace files will be stored
    },
    filename: (req, file, cb) => {
      const ext = file.originalname.split('.').pop();
      cb(null, `${file.fieldname}-${Date.now()}.${ext}`);
    }
});

const marketPlaceUpload = multer({storage : marketPlaceStorage});


// -----------------------routes for marketplace categories----------------------

router.post('/create-category', Auth, marketPlaceUpload.single('image'), createListingCategory);
router.get('/get-parent-categories', Auth, getRootCategories);
router.get('/get-all-categories', Auth, getAllCategories);
router.get('/get-category/:id', Auth, getCategoryById);
router.put('/edit-category/:id', Auth, marketPlaceUpload.single('image'), updateCategory);
router.delete('/delete-category/:id', Auth, deleteCategory);


// -----------------------routes for marketplace listings--------------------------
router.post('/create-listing/:id', Auth, marketPlaceUpload.array('images', 10), createListing);
router.put('/edit-listing/:id', Auth, marketPlaceUpload.array('images', 10), editListing);
router.delete('/delete-listing/:id', Auth, deleteListing);
router.get('/get-listingById/:id', Auth, getListingById);
router.get('/get-listings', Auth, getAllListings);
router.get('/user-listings', Auth, userOwnListings);
router.get('/filter-listing/:id', Auth, filterlisting);


export default router;