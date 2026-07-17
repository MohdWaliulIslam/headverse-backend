import jwt from "jsonwebtoken";
import asyncHandler from "express-async-handler";
import User from "../models/User.js";

export const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization?.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  }

  if (!token) {
    res.status(401);
    throw new Error("Not authorized, please log in");
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      res.status(401);
      throw new Error("User no longer exists");
    }
    if (user.isBlocked) {
      res.status(403);
      throw new Error("Your account has been blocked. Contact support.");
    }
    req.user = user;
    next();
  } catch (error) {
    res.status(401);
    throw new Error("Not authorized, token invalid or expired");
  }
});

// Does not fail if no token; just attaches user if present (for optional-auth routes)
export const attachUserIfPresent = asyncHandler(async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  }
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);
    } catch (e) {
      req.user = null;
    }
  }
  next();
});

export const admin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    return next();
  }
  res.status(403);
  throw new Error("Admin access required");
};

// Confirms the logged-in user has a seller account (any status).
// Use this for seller-only pages that must remain reachable while pending/rejected
// (e.g. profile, status banner) — pair with approvedSeller for actions that require approval.
export const seller = (req, res, next) => {
  if (req.user && req.user.role === "seller") {
    return next();
  }
  res.status(403);
  throw new Error("Seller access required");
};

// Confirms the logged-in seller has been approved by an admin.
// Use this on routes that create/modify data (products, order status updates).
export const approvedSeller = (req, res, next) => {
  if (req.user && req.user.role === "seller" && req.user.sellerStatus === "approved") {
    return next();
  }
  res.status(403);
  throw new Error("Your seller account is not approved yet. Please wait for admin approval.");
};
