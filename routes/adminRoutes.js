import express from "express";
import { protect, admin } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

import {
  createProduct, updateProduct, deleteProduct, deleteProductImage,
} from "../controllers/productController.js";
import {
  getAllCategoriesAdmin, createCategory, updateCategory, deleteCategory,
} from "../controllers/categoryController.js";
import {
  getAllOrdersAdmin, updateOrderStatus,
} from "../controllers/orderController.js";
import {
  getCoupons, createCoupon, updateCoupon, deleteCoupon,
} from "../controllers/couponController.js";
import {
  getAllBannersAdmin, createBanner, updateBanner, deleteBanner,
} from "../controllers/bannerController.js";
import {
  getAnalyticsSummary, getAllUsers, updateUser, deleteUser,
  getSellers, updateSellerStatus, deleteSeller,
} from "../controllers/adminController.js";
import {
  getContacts, getContactById, updateContactStatus, deleteContact,
} from "../controllers/contactController.js";

const router = express.Router();

router.use(protect, admin);

// Analytics
router.get("/analytics/summary", getAnalyticsSummary);

// Users (customers only — sellers have their own section below)
router.get("/users", getAllUsers);
router.put("/users/:id", updateUser);
router.delete("/users/:id", deleteUser);

// Sellers
router.get("/sellers", getSellers);
router.put("/sellers/:id/status", updateSellerStatus);
router.delete("/sellers/:id", deleteSeller);

// Support messages
router.get("/support", getContacts);
router.get("/support/:id", getContactById);
router.put("/support/:id/status", updateContactStatus);
router.delete("/support/:id", deleteContact);

// Products
router.post("/products", upload.array("images", 6), createProduct);
router.put("/products/:id", upload.array("images", 6), updateProduct);
router.delete("/products/:id/images/:publicId", deleteProductImage);
router.delete("/products/:id", deleteProduct);

// Categories
router.get("/categories", getAllCategoriesAdmin);
router.post("/categories", upload.single("image"), createCategory);
router.put("/categories/:id", upload.single("image"), updateCategory);
router.delete("/categories/:id", deleteCategory);

// Orders
router.get("/orders", getAllOrdersAdmin);
router.put("/orders/:id/status", updateOrderStatus);

// Coupons
router.get("/coupons", getCoupons);
router.post("/coupons", createCoupon);
router.put("/coupons/:id", updateCoupon);
router.delete("/coupons/:id", deleteCoupon);

// Banners
router.get("/banners", getAllBannersAdmin);
router.post("/banners", upload.single("image"), createBanner);
router.put("/banners/:id", upload.single("image"), updateBanner);
router.delete("/banners/:id", deleteBanner);

export default router;
