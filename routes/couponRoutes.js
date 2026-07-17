import express from "express";
import { validateCoupon } from "../controllers/couponController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();
router.get("/validate/:code", protect, validateCoupon);
export default router;
