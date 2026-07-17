import asyncHandler from "express-async-handler";
import crypto from "crypto";
import razorpay from "../config/razorpay.js";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";

const SHIPPING_FLAT = 0; // free shipping
const TAX_RATE = 0.0; // adjust as needed

const computeTotals = (items, couponDiscountPercent = 0) => {
  const itemsPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const discountAmount = Math.round(((itemsPrice * couponDiscountPercent) / 100) * 100) / 100;
  const taxPrice = Math.round((itemsPrice - discountAmount) * TAX_RATE * 100) / 100;
  const shippingPrice = itemsPrice > 0 ? SHIPPING_FLAT : 0;
  const totalPrice = Math.round((itemsPrice - discountAmount + taxPrice + shippingPrice) * 100) / 100;
  return { itemsPrice, discountAmount, taxPrice, shippingPrice, totalPrice };
};

// @desc Create a Razorpay order (initiate payment) from the user's cart
// @route POST /api/orders/create-payment
export const createPaymentOrder = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) {
    res.status(400);
    throw new Error("Your cart is empty");
  }
  const { totalPrice } = computeTotals(cart.items, cart.coupon?.discountPercent || 0);

  const razorpayOrder = await razorpay.orders.create({
    amount: Math.round(totalPrice * 100), // paise
    currency: "INR",
    receipt: `receipt_${Date.now()}`,
  });

  res.json({
    success: true,
    razorpayOrderId: razorpayOrder.id,
    amount: razorpayOrder.amount,
    currency: razorpayOrder.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
  });
});

// @desc Verify payment signature and create the order in DB
// @route POST /api/orders/verify-payment
export const verifyPaymentAndPlaceOrder = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, shippingAddress, addressId } = req.body;

  const generatedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (generatedSignature !== razorpay_signature) {
    res.status(400);
    throw new Error("Payment verification failed");
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) {
    res.status(400);
    throw new Error("Cart is empty");
  }

  const { itemsPrice, discountAmount, taxPrice, shippingPrice, totalPrice } = computeTotals(
    cart.items,
    cart.coupon?.discountPercent || 0
  );

  const order = await Order.create({
    user: req.user._id,
    orderItems: cart.items.map((i) => ({
      product: i.product,
      name: i.name,
      image: i.image,
      price: i.price,
      color: i.color,
      quantity: i.quantity,
    })),
    shippingAddress,
    paymentMethod: "Razorpay",
    paymentResult: {
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      status: "paid",
    },
    itemsPrice,
    shippingPrice,
    taxPrice,
    discountAmount,
    couponCode: cart.coupon?.code,
    totalPrice,
    isPaid: true,
    paidAt: new Date(),
    orderStatus: "Processing",
    trackingHistory: [{ status: "Processing", note: "Payment received, order is being prepared" }],
  });

  // Decrement stock & increment soldCount
  await Promise.all(
    cart.items.map((i) =>
      Product.findByIdAndUpdate(i.product, { $inc: { stock: -i.quantity, soldCount: i.quantity } })
    )
  );

  if (cart.coupon?.code) {
    await Coupon.findOneAndUpdate({ code: cart.coupon.code }, { $inc: { usedCount: 1 } });
  }

  cart.items = [];
  cart.coupon = undefined;
  await cart.save();

  res.status(201).json({ success: true, order });
});

// @desc Place a Cash on Delivery order (optional payment method)
// @route POST /api/orders/cod
export const placeCodOrder = asyncHandler(async (req, res) => {
  const { shippingAddress } = req.body;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) {
    res.status(400);
    throw new Error("Cart is empty");
  }
  const { itemsPrice, discountAmount, taxPrice, shippingPrice, totalPrice } = computeTotals(
    cart.items,
    cart.coupon?.discountPercent || 0
  );
  const order = await Order.create({
    user: req.user._id,
    orderItems: cart.items,
    shippingAddress,
    paymentMethod: "COD",
    itemsPrice,
    shippingPrice,
    taxPrice,
    discountAmount,
    couponCode: cart.coupon?.code,
    totalPrice,
    isPaid: false,
    orderStatus: "Processing",
    trackingHistory: [{ status: "Processing", note: "Order placed with Cash on Delivery" }],
  });
  await Promise.all(
    cart.items.map((i) => Product.findByIdAndUpdate(i.product, { $inc: { stock: -i.quantity, soldCount: i.quantity } }))
  );
  cart.items = [];
  cart.coupon = undefined;
  await cart.save();
  res.status(201).json({ success: true, order });
});

// @desc Get logged-in user's orders
// @route GET /api/orders/my
export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, orders });
});

// @desc Get single order (owner or admin)
// @route GET /api/orders/:id
export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate("user", "name email");
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    res.status(403);
    throw new Error("Not authorized to view this order");
  }
  res.json({ success: true, order });
});

// ---------- Admin ----------

// @desc Get all orders (admin)
// @route GET /api/admin/orders
export const getAllOrdersAdmin = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const query = {};
  if (status) query.orderStatus = status;
  const pageNum = Number(page);
  const limitNum = Number(limit);
  const [orders, total] = await Promise.all([
    Order.find(query)
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Order.countDocuments(query),
  ]);
  res.json({ success: true, orders, page: pageNum, pages: Math.ceil(total / limitNum), total });
});

// @desc Update order status (admin)
// @route PUT /api/admin/orders/:id/status
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const order = await Order.findById(req.params.id).populate("user", "name email");
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  order.orderStatus = status;
  order.trackingHistory.push({ status, note });
  if (status === "Delivered") order.deliveredAt = new Date();
  await order.save();
  res.json({ success: true, order });
});
