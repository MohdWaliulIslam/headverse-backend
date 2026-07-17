import asyncHandler from "express-async-handler";
import User, { SECURITY_QUESTIONS } from "../models/User.js";
import generateToken, { setTokenCookie } from "../utils/generateToken.js";

// @desc Register a new customer account (direct — no OTP/email verification)
// @route POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, securityQuestion, securityAnswer } = req.body;

  if (!name || !email || !password || !securityQuestion || !securityAnswer) {
    res.status(400);
    throw new Error("Please fill in all required fields");
  }
  if (!SECURITY_QUESTIONS.includes(securityQuestion)) {
    res.status(400);
    throw new Error("Please choose a valid security question");
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(400);
    throw new Error("Email already exists.");
  }

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    securityQuestion,
    securityAnswer,
  });

  const token = generateToken(user._id);
  setTokenCookie(res, token);

  res.status(201).json({
    success: true,
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

// @desc Register a new seller account (no OTP — reviewed by admin instead)
// @route POST /api/auth/seller/register
export const sellerRegister = asyncHandler(async (req, res) => {
  const {
    businessName, ownerName, email, phone, password, confirmPassword,
    businessAddress, gstNumber, securityQuestion, securityAnswer,
  } = req.body;

  if (!businessName || !ownerName || !email || !phone || !password || !businessAddress || !securityQuestion || !securityAnswer) {
    res.status(400);
    throw new Error("Please fill in all required fields");
  }
  if (password !== confirmPassword) {
    res.status(400);
    throw new Error("Passwords do not match");
  }
  if (!SECURITY_QUESTIONS.includes(securityQuestion)) {
    res.status(400);
    throw new Error("Please choose a valid security question");
  }
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(400);
    throw new Error("Email already exists.");
  }

  let businessLogo = { url: "", publicId: "" };
  if (req.file) {
    const { uploadToCloudinary } = await import("../config/cloudinary.js");
    const up = await uploadToCloudinary(req.file.buffer, "headverse/sellers");
    businessLogo = { url: up.secure_url, publicId: up.public_id };
  }

  const seller = await User.create({
    name: ownerName,
    email: email.toLowerCase(),
    password,
    phone,
    role: "seller",
    sellerStatus: "pending",
    businessName,
    businessAddress,
    gstNumber,
    businessLogo,
    securityQuestion,
    securityAnswer,
  });

  res.status(201).json({
    success: true,
    message: "Your seller application has been submitted. You can check your approval status by logging in once it's reviewed.",
    seller: { _id: seller._id, businessName: seller.businessName, email: seller.email, sellerStatus: seller.sellerStatus },
  });
});

// @desc Login with email/password
// @route POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email?.toLowerCase() }).select("+password");
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }
  if (user.isBlocked) {
    res.status(403);
    throw new Error("Your account has been blocked. Contact support.");
  }
  const token = generateToken(user._id);
  setTokenCookie(res, token);
  res.json({
    success: true,
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      sellerStatus: user.sellerStatus,
      businessName: user.businessName,
    },
  });
});

// @desc Step 1 of password recovery — look up the user's security question by email
// @route POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email?.toLowerCase() });
  if (!user) {
    res.status(404);
    throw new Error("Email not found.");
  }
  res.json({ success: true, securityQuestion: user.securityQuestion });
});

// @desc Step 2 of password recovery — verify the security answer and set a new password
// @route POST /api/auth/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
  const { email, securityAnswer, newPassword } = req.body;
  if (!email || !securityAnswer || !newPassword) {
    res.status(400);
    throw new Error("Please fill in all required fields");
  }
  const user = await User.findOne({ email: email.toLowerCase() }).select("+securityAnswer");
  if (!user) {
    res.status(404);
    throw new Error("Email not found.");
  }
  const isMatch = await user.matchSecurityAnswer(securityAnswer);
  if (!isMatch) {
    res.status(400);
    throw new Error("Incorrect security answer.");
  }
  user.password = newPassword;
  await user.save();
  res.json({ success: true, message: "Password updated successfully." });
});

// @desc Get current logged in user
// @route GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

// @desc Logout
// @route POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  res.cookie("token", "", { expires: new Date(0) });
  res.json({ success: true, message: "Logged out" });
});
