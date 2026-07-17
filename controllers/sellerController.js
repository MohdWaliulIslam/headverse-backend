import asyncHandler from "express-async-handler";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary.js";

// @desc Get the logged-in seller's own profile (works at any sellerStatus)
// @route GET /api/seller/profile
export const getSellerProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, seller: req.user });
});

// @desc Update the logged-in seller's business profile
// @route PUT /api/seller/profile
export const updateSellerProfile = asyncHandler(async (req, res) => {
  const seller = await User.findById(req.user._id);
  const { name, businessName, businessAddress, gstNumber, phone } = req.body;
  if (name) seller.name = name;
  if (businessName) seller.businessName = businessName;
  if (businessAddress) seller.businessAddress = businessAddress;
  if (gstNumber !== undefined) seller.gstNumber = gstNumber;
  if (phone) seller.phone = phone;

  if (req.file) {
    if (seller.businessLogo?.publicId) await deleteFromCloudinary(seller.businessLogo.publicId);
    const up = await uploadToCloudinary(req.file.buffer, "headverse/sellers");
    seller.businessLogo = { url: up.secure_url, publicId: up.public_id };
  }

  await seller.save();
  res.json({ success: true, seller });
});

// @desc Simple dashboard summary for the logged-in seller
// @route GET /api/seller/dashboard-summary
export const getSellerDashboardSummary = asyncHandler(async (req, res) => {
  const sellerId = req.user._id;
  const [totalProducts, myProducts] = await Promise.all([
    Product.countDocuments({ sellerId }),
    Product.find({ sellerId }).select("_id soldCount price discountPrice stock"),
  ]);

  const productIds = myProducts.map((p) => p._id.toString());
  const orders = await Order.find({ "orderItems.product": { $in: productIds } });

  let totalRevenue = 0;
  const orderIds = new Set();
  orders.forEach((order) => {
    const mine = order.orderItems.filter((i) => productIds.includes(i.product.toString()));
    if (mine.length > 0) {
      orderIds.add(order._id.toString());
      mine.forEach((i) => {
        if (order.isPaid) totalRevenue += i.price * i.quantity;
      });
    }
  });

  const lowStock = myProducts.filter((p) => p.stock <= 5).length;

  res.json({
    success: true,
    summary: { totalProducts, totalOrders: orderIds.size, totalRevenue, lowStock },
  });
});

// @desc Get products owned by the logged-in seller
// @route GET /api/seller/products
export const getMyProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ sellerId: req.user._id }).populate("category", "name slug").sort({ createdAt: -1 });
  res.json({ success: true, products });
});

// @desc Create a product owned by the logged-in seller
// @route POST /api/seller/products
export const createMyProduct = asyncHandler(async (req, res) => {
  const body = req.body;
  let images = [];
  if (req.files && req.files.length > 0) {
    const uploads = await Promise.all(req.files.map((f) => uploadToCloudinary(f.buffer, "headverse/products")));
    images = uploads.map((u) => ({ url: u.secure_url, publicId: u.public_id }));
  }
  const product = await Product.create({
    ...body,
    sellerId: req.user._id,
    colors: body.colors ? JSON.parse(body.colors) : [],
    features: body.features ? JSON.parse(body.features) : [],
    tags: body.tags ? JSON.parse(body.tags) : [],
    specifications: body.specifications ? JSON.parse(body.specifications) : {},
    images,
  });
  res.status(201).json({ success: true, product });
});

// @desc Update a product owned by the logged-in seller
// @route PUT /api/seller/products/:id
export const updateMyProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  if (!product.sellerId || product.sellerId.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("You can only edit your own products");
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

// @desc Delete a product owned by the logged-in seller
// @route DELETE /api/seller/products/:id
export const deleteMyProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  if (!product.sellerId || product.sellerId.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("You can only delete your own products");
  }
  await Promise.all(product.images.map((img) => deleteFromCloudinary(img.publicId)));
  await product.deleteOne();
  res.json({ success: true, message: "Product deleted" });
});

// @desc Get orders that contain at least one of the seller's products
// @route GET /api/seller/orders
export const getMyOrders = asyncHandler(async (req, res) => {
  const myProductIds = await Product.find({ sellerId: req.user._id }).distinct("_id");
  const orders = await Order.find({ "orderItems.product": { $in: myProductIds } })
    .populate("user", "name email")
    .sort({ createdAt: -1 });

  // Only return the line items that belong to this seller, so their dashboard
  // never shows another seller's products within a shared order.
  const scoped = orders.map((order) => {
    const mine = order.orderItems.filter((i) => myProductIds.some((id) => id.toString() === i.product.toString()));
    return {
      _id: order._id,
      user: order.user,
      orderItems: mine,
      orderStatus: order.orderStatus,
      isPaid: order.isPaid,
      paidAt: order.paidAt,
      shippingAddress: order.shippingAddress,
      createdAt: order.createdAt,
    };
  });

  res.json({ success: true, orders: scoped });
});

// @desc Update the status of an order containing the seller's product
// @route PUT /api/seller/orders/:id/status
// NOTE: HeadVerse orders aren't split per seller, so this updates the whole
// order's status. This is fine for a single-seller-per-order marketplace;
// if orders regularly mix multiple sellers, split Order into per-seller
// sub-orders before relying on this in production.
export const updateMyOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const myProductIds = await Product.find({ sellerId: req.user._id }).distinct("_id");
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  const owns = order.orderItems.some((i) => myProductIds.some((id) => id.toString() === i.product.toString()));
  if (!owns) {
    res.status(403);
    throw new Error("This order does not contain any of your products");
  }
  order.orderStatus = status;
  order.trackingHistory.push({ status, note: `Updated by seller ${req.user.businessName || req.user.name}` });
  if (status === "Delivered") order.deliveredAt = new Date();
  await order.save();
  res.json({ success: true, order });
});
