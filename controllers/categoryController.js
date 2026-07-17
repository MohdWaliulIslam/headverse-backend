import asyncHandler from "express-async-handler";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary.js";

// @desc Get all active categories
// @route GET /api/categories
export const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });
  res.json({ success: true, categories });
});

// @desc Get all categories (admin - includes inactive)
// @route GET /api/admin/categories
export const getAllCategoriesAdmin = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ createdAt: -1 });
  res.json({ success: true, categories });
});

// @desc Create category (admin)
// @route POST /api/admin/categories
export const createCategory = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  let image = { url: "", publicId: "" };
  if (req.file) {
    const up = await uploadToCloudinary(req.file.buffer, "headverse/categories");
    image = { url: up.secure_url, publicId: up.public_id };
  }
  const category = await Category.create({ name, description, image });
  res.status(201).json({ success: true, category });
});

// @desc Update category (admin)
// @route PUT /api/admin/categories/:id
export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    res.status(404);
    throw new Error("Category not found");
  }
  const { name, description, isActive } = req.body;
  if (name) category.name = name;
  if (description !== undefined) category.description = description;
  if (isActive !== undefined) category.isActive = isActive;
  if (req.file) {
    if (category.image?.publicId) await deleteFromCloudinary(category.image.publicId);
    const up = await uploadToCloudinary(req.file.buffer, "headverse/categories");
    category.image = { url: up.secure_url, publicId: up.public_id };
  }
  await category.save();
  res.json({ success: true, category });
});

// @desc Delete category (admin)
// @route DELETE /api/admin/categories/:id
export const deleteCategory = asyncHandler(async (req, res) => {
  const inUse = await Product.countDocuments({ category: req.params.id });
  if (inUse > 0) {
    res.status(400);
    throw new Error("Cannot delete category that still has products assigned to it");
  }
  const category = await Category.findById(req.params.id);
  if (!category) {
    res.status(404);
    throw new Error("Category not found");
  }
  if (category.image?.publicId) await deleteFromCloudinary(category.image.publicId);
  await category.deleteOne();
  res.json({ success: true, message: "Category deleted" });
});
