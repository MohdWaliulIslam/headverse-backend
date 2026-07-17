import express from "express";
import { protect, seller, approvedSeller } from "../middleware/auth.js";
import upload from "../middleware/upload.js";
import {
  getSellerProfile, updateSellerProfile, getSellerDashboardSummary,
  getMyProducts, createMyProduct, updateMyProduct, deleteMyProduct,
  getMyOrders, updateMyOrderStatus,
} from "../controllers/sellerController.js";

const router = express.Router();

// Any logged-in seller (any status) can view/edit their own profile and see their status —
// this is what lets a pending/rejected seller see why they can't access the rest of the dashboard.
router.use(protect, seller);
router.get("/profile", getSellerProfile);
router.put("/profile", upload.single("businessLogo"), updateSellerProfile);

// Everything below requires an approved seller account
router.get("/dashboard-summary", approvedSeller, getSellerDashboardSummary);

router.get("/products", approvedSeller, getMyProducts);
router.post("/products", approvedSeller, upload.array("images", 6), createMyProduct);
router.put("/products/:id", approvedSeller, upload.array("images", 6), updateMyProduct);
router.delete("/products/:id", approvedSeller, deleteMyProduct);

router.get("/orders", approvedSeller, getMyOrders);
router.put("/orders/:id/status", approvedSeller, updateMyOrderStatus);

export default router;
