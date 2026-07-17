import asyncHandler from "express-async-handler";
import User from "../models/User.js";
import Product from "../models/Product.js";

// @desc Get wishlist
// @route GET /api/wishlist
export const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: "wishlist",
    populate: { path: "category", select: "name slug" },
  });
  res.json({ success: true, wishlist: user.wishlist });
});

// @desc Toggle product in wishlist
// @route POST /api/wishlist/:productId
export const toggleWishlist = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  const user = await User.findById(req.user._id);
  const idx = user.wishlist.findIndex((id) => id.toString() === req.params.productId);
  let added;
  if (idx > -1) {
    user.wishlist.splice(idx, 1);
    added = false;
  } else {
    user.wishlist.push(product._id);
    added = true;
  }
  await user.save();
  res.json({ success: true, added, wishlist: user.wishlist });
});
