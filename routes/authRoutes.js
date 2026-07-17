import express from "express";
import {
  register, sellerRegister, login,
  forgotPassword, resetPassword, getMe, logout,
} from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/me", protect, getMe);
router.post("/logout", logout);

// Seller registration — single business form, reviewed by admin (no email/OTP)
router.post("/seller/register", upload.single("businessLogo"), sellerRegister);

export default router;
