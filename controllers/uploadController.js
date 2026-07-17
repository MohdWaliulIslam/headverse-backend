import asyncHandler from "express-async-handler";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary.js";
import User from "../models/User.js";

// @desc Upload/update current user's avatar
// @route POST /api/upload/avatar
export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error("No image provided");
  }
  const user = await User.findById(req.user._id);
  if (user.avatar?.publicId) await deleteFromCloudinary(user.avatar.publicId);
  const up = await uploadToCloudinary(req.file.buffer, "headverse/avatars");
  user.avatar = { url: up.secure_url, publicId: up.public_id };
  await user.save();
  res.json({ success: true, avatar: user.avatar });
});
