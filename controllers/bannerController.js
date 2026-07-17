import asyncHandler from "express-async-handler";
import Banner from "../models/Banner.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary.js";

// @desc Get active banners (public)
// @route GET /api/banners
export const getBanners = asyncHandler(async (req, res) => {
  const { position } = req.query;
  const query = { isActive: true };
  if (position) query.position = position;
  const banners = await Banner.find(query).sort({ order: 1 });
  res.json({ success: true, banners });
});

// @desc Get all banners (admin)
// @route GET /api/admin/banners
export const getAllBannersAdmin = asyncHandler(async (req, res) => {
  const banners = await Banner.find().sort({ order: 1 });
  res.json({ success: true, banners });
});

// @desc Create banner (admin)
// @route POST /api/admin/banners
export const createBanner = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error("Banner image is required");
  }
  const up = await uploadToCloudinary(req.file.buffer, "headverse/banners");
  const banner = await Banner.create({
    ...req.body,
    image: { url: up.secure_url, publicId: up.public_id },
  });
  res.status(201).json({ success: true, banner });
});

// @desc Update banner (admin)
// @route PUT /api/admin/banners/:id
export const updateBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findById(req.params.id);
  if (!banner) {
    res.status(404);
    throw new Error("Banner not found");
  }
  Object.assign(banner, req.body);
  if (req.file) {
    if (banner.image?.publicId) await deleteFromCloudinary(banner.image.publicId);
    const up = await uploadToCloudinary(req.file.buffer, "headverse/banners");
    banner.image = { url: up.secure_url, publicId: up.public_id };
  }
  await banner.save();
  res.json({ success: true, banner });
});

// @desc Delete banner (admin)
// @route DELETE /api/admin/banners/:id
export const deleteBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findById(req.params.id);
  if (!banner) {
    res.status(404);
    throw new Error("Banner not found");
  }
  if (banner.image?.publicId) await deleteFromCloudinary(banner.image.publicId);
  await banner.deleteOne();
  res.json({ success: true, message: "Banner deleted" });
});
