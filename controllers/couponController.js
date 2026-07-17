import asyncHandler from "express-async-handler";
import Coupon from "../models/Coupon.js";

// @desc Get all coupons (admin)
// @route GET /api/admin/coupons
export const getCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ success: true, coupons });
});

// @desc Create coupon (admin)
// @route POST /api/admin/coupons
export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  res.status(201).json({ success: true, coupon });
});

// @desc Update coupon (admin)
// @route PUT /api/admin/coupons/:id
export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!coupon) {
    res.status(404);
    throw new Error("Coupon not found");
  }
  res.json({ success: true, coupon });
});

// @desc Delete coupon (admin)
// @route DELETE /api/admin/coupons/:id
export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) {
    res.status(404);
    throw new Error("Coupon not found");
  }
  res.json({ success: true, message: "Coupon deleted" });
});

// @desc Validate a coupon code (public, logged-in user)
// @route GET /api/coupons/validate/:code
export const validateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findOne({ code: req.params.code.toUpperCase(), isActive: true });
  if (!coupon || coupon.expiresAt < new Date() || coupon.usedCount >= coupon.usageLimit) {
    res.status(400);
    throw new Error("Invalid or expired coupon code");
  }
  res.json({ success: true, coupon });
});
