import mongoose from "mongoose";
import bcrypt from "bcryptjs";

export const SECURITY_QUESTIONS = [
  "What is your mother's first name?",
  "What was your first school name?",
  "What is your favourite color?",
  "What is your favourite food?",
  "What is your childhood nickname?",
  "What city were you born in?",
];

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, default: "Home" },
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, default: "India" },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: [true, "Password is required"], minlength: 6, select: false },
    phone: { type: String },
    avatar: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },
    role: { type: String, enum: ["user", "seller", "admin"], default: "user" },
    isVerified: { type: Boolean, default: true },
    addresses: [addressSchema],
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    isBlocked: { type: Boolean, default: false },

    // Password recovery — replaces the old email/OTP flow
    securityQuestion: { type: String, enum: SECURITY_QUESTIONS, required: [true, "Security question is required"] },
    securityAnswer: { type: String, required: [true, "Security answer is required"], select: false },

    // Seller-only fields (present only when role === "seller")
    sellerStatus: { type: String, enum: ["pending", "approved", "rejected", "blocked"], default: undefined },
    businessName: { type: String, trim: true },
    businessAddress: { type: String, trim: true },
    gstNumber: { type: String, trim: true },
    businessLogo: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 10);
  }
  if (this.isModified("securityAnswer")) {
    // Normalize (trim + lowercase) before hashing so answer matching isn't case/whitespace sensitive
    this.securityAnswer = await bcrypt.hash(this.securityAnswer.trim().toLowerCase(), 10);
  }
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.matchSecurityAnswer = async function (enteredAnswer) {
  return bcrypt.compare((enteredAnswer || "").trim().toLowerCase(), this.securityAnswer);
};

export default mongoose.model("User", userSchema);
