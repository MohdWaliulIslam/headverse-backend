import asyncHandler from "express-async-handler";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
};

// @desc Get logged in user's cart
// @route GET /api/cart
export const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  res.json({ success: true, cart });
});

// @desc Add item to cart
// @route POST /api/cart
export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1, color } = req.body;
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    res.status(404);
    throw new Error("Product not found");
  }
  if (product.stock < quantity) {
    res.status(400);
    throw new Error("Not enough stock available");
  }
  const cart = await getOrCreateCart(req.user._id);
  const existingItem = cart.items.find(
    (i) => i.product.toString() === productId && i.color === (color || undefined)
  );
  if (existingItem) {
    existingItem.quantity += Number(quantity);
  } else {
    cart.items.push({
      product: product._id,
      name: product.name,
      image: product.images[0]?.url || "",
      price: product.discountPrice > 0 ? product.discountPrice : product.price,
      color,
      quantity: Number(quantity),
    });
  }
  await cart.save();
  res.status(201).json({ success: true, cart });
});

// @desc Update cart item quantity
// @route PUT /api/cart/:itemId
export const updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body;
  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (!item) {
    res.status(404);
    throw new Error("Cart item not found");
  }
  if (quantity <= 0) {
    item.deleteOne();
  } else {
    item.quantity = quantity;
  }
  await cart.save();
  res.json({ success: true, cart });
});

// @desc Remove item from cart
// @route DELETE /api/cart/:itemId
export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = cart.items.filter((i) => i._id.toString() !== req.params.itemId);
  await cart.save();
  res.json({ success: true, cart });
});

// @desc Clear cart
// @route DELETE /api/cart
export const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  cart.coupon = undefined;
  await cart.save();
  res.json({ success: true, cart });
});

// @desc Apply coupon to cart
// @route POST /api/cart/apply-coupon
export const applyCouponToCart = asyncHandler(async (req, res) => {
  const { code } = req.body;
  const Coupon = (await import("../models/Coupon.js")).default;
  const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });
  if (!coupon || coupon.expiresAt < new Date() || coupon.usedCount >= coupon.usageLimit) {
    res.status(400);
    throw new Error("Invalid or expired coupon code");
  }
  const cart = await getOrCreateCart(req.user._id);
  const subtotal = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  if (subtotal < coupon.minOrderValue) {
    res.status(400);
    throw new Error(`Minimum order value for this coupon is ₹${coupon.minOrderValue}`);
  }
  cart.coupon = { code: coupon.code, discountPercent: coupon.discountPercent };
  await cart.save();
  res.json({ success: true, cart });
});
