import asyncHandler from "express-async-handler";
import User from "../models/User.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";

// @desc Dashboard analytics summary
// @route GET /api/admin/analytics/summary
export const getAnalyticsSummary = asyncHandler(async (req, res) => {
  const [totalUsers, totalSellers, pendingSellers, totalOrders, totalProducts, revenueAgg, statusAgg, lowStock] = await Promise.all([
    User.countDocuments({ role: "user" }),
    User.countDocuments({ role: "seller" }),
    User.countDocuments({ role: "seller", sellerStatus: "pending" }),
    Order.countDocuments(),
    Product.countDocuments(),
    Order.aggregate([{ $match: { isPaid: true } }, { $group: { _id: null, total: { $sum: "$totalPrice" } } }]),
    Order.aggregate([{ $group: { _id: "$orderStatus", count: { $sum: 1 } } }]),
    Product.find({ stock: { $lte: 5 } }).select("name stock").limit(10),
  ]);

  const totalRevenue = revenueAgg[0]?.total || 0;

  const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const salesTrend = await Order.aggregate([
    { $match: { isPaid: true, createdAt: { $gte: last30Days } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        revenue: { $sum: "$totalPrice" },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const topProducts = await Product.find().sort({ soldCount: -1 }).limit(5).select("name soldCount price images");

  res.json({
    success: true,
    summary: {
      totalUsers,
      totalSellers,
      pendingSellers,
      totalOrders,
      totalProducts,
      totalRevenue,
      ordersByStatus: statusAgg,
      lowStock,
      salesTrend,
      topProducts,
    },
  });
});

// @desc Get all customers (admin) — sellers have their own list under /admin/sellers
// @route GET /api/admin/users
export const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ role: "user" }).select("-password").sort({ createdAt: -1 });
  res.json({ success: true, users });
});

// @desc Update user role or block status (admin)
// @route PUT /api/admin/users/:id
export const updateUser = asyncHandler(async (req, res) => {
  const { role, isBlocked } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  if (role) user.role = role;
  if (isBlocked !== undefined) user.isBlocked = isBlocked;
  await user.save();
  res.json({ success: true, user: { ...user.toObject(), password: undefined } });
});

// @desc Delete user (admin)
// @route DELETE /api/admin/users/:id
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  await user.deleteOne();
  res.json({ success: true, message: "User deleted" });
});

// ---------- Sellers ----------

// @desc Get all sellers (admin) — optionally filter by sellerStatus
// @route GET /api/admin/sellers
export const getSellers = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const query = { role: "seller" };
  if (status) query.sellerStatus = status;
  const sellers = await User.find(query).select("-password").sort({ createdAt: -1 });
  res.json({ success: true, sellers });
});

// @desc Approve / reject / suspend a seller (admin)
// @route PUT /api/admin/sellers/:id/status
export const updateSellerStatus = asyncHandler(async (req, res) => {
  const { sellerStatus } = req.body;
  if (!["pending", "approved", "rejected", "blocked"].includes(sellerStatus)) {
    res.status(400);
    throw new Error("Invalid seller status");
  }
  const seller = await User.findById(req.params.id);
  if (!seller || seller.role !== "seller") {
    res.status(404);
    throw new Error("Seller not found");
  }
  seller.sellerStatus = sellerStatus;
  await seller.save();
  res.json({ success: true, seller: { ...seller.toObject(), password: undefined } });
});

// @desc Delete a seller account (admin)
// @route DELETE /api/admin/sellers/:id
export const deleteSeller = asyncHandler(async (req, res) => {
  const seller = await User.findById(req.params.id);
  if (!seller || seller.role !== "seller") {
    res.status(404);
    throw new Error("Seller not found");
  }
  await seller.deleteOne();
  res.json({ success: true, message: "Seller account deleted" });
});
