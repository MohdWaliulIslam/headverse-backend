import asyncHandler from "express-async-handler";
import Product from "../models/Product.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary.js";

// @desc Get products with search, filter, sort, pagination
// @route GET /api/products
export const getProducts = asyncHandler(async (req, res) => {
  const {
    keyword,
    category,
    type,
    minPrice,
    maxPrice,
    rating,
    sort,
    page = 1,
    limit = 12,
    featured,
  } = req.query;

  const query = { isActive: true };

  if (keyword) query.$text = { $search: keyword };
  if (category) query.category = category;
  if (type) query.type = type;
  if (featured) query.isFeatured = featured === "true";
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = Number(minPrice);
    if (maxPrice) query.price.$lte = Number(maxPrice);
  }
  if (rating) query.ratingsAverage = { $gte: Number(rating) };

  let sortOption = { createdAt: -1 };
  if (sort === "price-asc") sortOption = { price: 1 };
  if (sort === "price-desc") sortOption = { price: -1 };
  if (sort === "rating") sortOption = { ratingsAverage: -1 };
  if (sort === "popular") sortOption = { soldCount: -1 };

  const pageNum = Number(page);
  const limitNum = Number(limit);

  const [products, total] = await Promise.all([
    Product.find(query)
      .populate("category", "name slug")
      .sort(sortOption)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Product.countDocuments(query),
  ]);

  res.json({
    success: true,
    products,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
    total,
  });
});

// @desc Get single product by slug or id
// @route GET /api/products/:idOrSlug
export const getProductByIdOrSlug = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = idOrSlug.match(/^[0-9a-fA-F]{24}$/) ? { _id: idOrSlug } : { slug: idOrSlug };
  const product = await Product.findOne(query).populate("category", "name slug").populate("reviews.user", "name avatar");
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  res.json({ success: true, product });
});

// @desc Get featured products
// @route GET /api/products/featured/list
export const getFeaturedProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ isFeatured: true, isActive: true }).limit(8).populate("category", "name slug");
  res.json({ success: true, products });
});

// @desc Create product (admin)
// @route POST /api/admin/products
export const createProduct = asyncHandler(async (req, res) => {
  const body = req.body;
  let images = [];
  if (req.files && req.files.length > 0) {
    const uploads = await Promise.all(req.files.map((f) => uploadToCloudinary(f.buffer, "headverse/products")));
    images = uploads.map((u) => ({ url: u.secure_url, publicId: u.public_id }));
  }
  const product = await Product.create({
    ...body,
    colors: body.colors ? JSON.parse(body.colors) : [],
    features: body.features ? JSON.parse(body.features) : [],
    tags: body.tags ? JSON.parse(body.tags) : [],
    specifications: body.specifications ? JSON.parse(body.specifications) : {},
    images,
  });
  res.status(201).json({ success: true, product });
});

// @desc Update product (admin)
// @route PUT /api/admin/products/:id
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  const body = req.body;
  const fields = ["name", "brand", "description", "category", "type", "price", "discountPrice", "stock", "sku", "isFeatured", "isActive"];
  fields.forEach((f) => {
    if (body[f] !== undefined) product[f] = body[f];
  });
  if (body.colors) product.colors = JSON.parse(body.colors);
  if (body.features) product.features = JSON.parse(body.features);
  if (body.tags) product.tags = JSON.parse(body.tags);
  if (body.specifications) product.specifications = JSON.parse(body.specifications);

  if (req.files && req.files.length > 0) {
    const uploads = await Promise.all(req.files.map((f) => uploadToCloudinary(f.buffer, "headverse/products")));
    product.images.push(...uploads.map((u) => ({ url: u.secure_url, publicId: u.public_id })));
  }

  await product.save();
  res.json({ success: true, product });
});

// @desc Delete a single image from a product (admin)
// @route DELETE /api/admin/products/:id/images/:publicId
export const deleteProductImage = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  const publicId = decodeURIComponent(req.params.publicId);
  await deleteFromCloudinary(publicId);
  product.images = product.images.filter((img) => img.publicId !== publicId);
  await product.save();
  res.json({ success: true, product });
});

// @desc Delete product (admin)
// @route DELETE /api/admin/products/:id
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  await Promise.all(product.images.map((img) => deleteFromCloudinary(img.publicId)));
  await product.deleteOne();
  res.json({ success: true, message: "Product deleted" });
});

// @desc Add a product review
// @route POST /api/products/:id/reviews
export const addReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  const alreadyReviewed = product.reviews.find((r) => r.user.toString() === req.user._id.toString());
  if (alreadyReviewed) {
    res.status(400);
    throw new Error("You have already reviewed this product");
  }
  product.reviews.push({ user: req.user._id, name: req.user.name, rating: Number(rating), comment });
  product.recalculateRatings();
  await product.save();
  res.status(201).json({ success: true, message: "Review added" });
});
