import dotenv from "dotenv";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";

dotenv.config();
await connectDB();

const run = async () => {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@headverse.com";
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: "HeadVerse Admin",
      email: adminEmail,
      password: process.env.ADMIN_PASSWORD || "Admin@12345",
      role: "admin",
      isVerified: true,
      securityQuestion: "What is your favourite color?",
      securityAnswer: process.env.ADMIN_SECURITY_ANSWER || "black",
    });
    console.log(`Admin user created: ${adminEmail}`);
  } else {
    console.log("Admin user already exists");
  }
  const categories = [
    {
      name: "Over-Ear",
      description: "Premium over-ear headphones",
      image:
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800",
    },
    {
      name: "In-Ear",
      description: "Professional wired earphones",
      image:
        "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=800",
    },
    {
      name: "True Wireless",
      description: "Wireless earbuds",
      image:
        "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800",
    },
    {
      name: "Gaming",
      description: "Gaming headsets",
      image:
        "https://images.unsplash.com/photo-1599669454699-248893623440?w=800",
    },
    {
      name: "Speakers",
      description: "Bluetooth speakers",
      image:
        "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800",
    },
  ];
  const categoryDocs = {};
  for (const item of categories) {
    let cat = await Category.findOne({ name: item.name });
    if (!cat) {
      cat = await Category.create({
        name: item.name,
        description: item.description,
        image: {
          url: item.image,
          publicId: "",
        },
      });
    }
    categoryDocs[item.name] = cat;
  }
  console.log("Categories ready");
  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    const sample = [
      {
        name: "Aether Pro Over-Ear",
        brand: "HeadVerse",
        description: "Studio-grade over-ear headphones with adaptive noise cancellation and 40-hour battery life.",
        category: categoryDocs["Over-Ear"]._id,
        type: "Over-Ear",
        price: 249.99,
        discountPrice: 199.99,
        stock: 25,
        colors: ["Matte Black", "Copper"],
        features: ["Active Noise Cancellation", "40hr Battery", "Bluetooth 5.3", "Memory Foam Ear Cups"],
        images: [{ url: "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800", publicId: "" }],
        isFeatured: true,
      },
      {
        name: "Nimbus True Wireless",
        brand: "HeadVerse",
        description: "Compact true wireless earbuds with spatial audio and IPX5 water resistance.",
        category: categoryDocs["True Wireless"]._id,
        type: "True Wireless",
        price: 149.99,
        discountPrice: 0,
        stock: 40,
        colors: ["White", "Graphite"],
        features: ["Spatial Audio", "IPX5", "24hr with case", "Touch Controls"],
        images: [{ url: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800", publicId: "" }],
        isFeatured: true,
      },
      {
        name: "Riftline Gaming Headset",
        brand: "HeadVerse",
        description: "Low-latency wireless gaming headset with 7.1 surround and detachable mic.",
        category: categoryDocs["Gaming"]._id,
        type: "Gaming",
        price: 179.99,
        discountPrice: 159.99,
        stock: 18,
        colors: ["Black/Copper"],
        features: ["7.1 Surround", "2.4GHz Wireless", "Detachable Mic", "RGB Lighting"],
        images: [{ url: "https://images.unsplash.com/photo-1599669454699-248893623440?w=800", publicId: "" }],
        isFeatured: true,
      },
      {
        name: "Cinder In-Ear Monitors",
        brand: "HeadVerse",
        description: "Reference-tuned in-ear monitors with dual balanced armature drivers.",
        category: categoryDocs["In-Ear"]._id,
        type: "In-Ear",
        price: 89.99,
        discountPrice: 0,
        stock: 60,
        colors: ["Clear", "Black"],
        features: ["Dual Balanced Armature", "Detachable Cable", "Included Foam Tips"],
        images: [{ url: "https://m.media-amazon.com/images/I/71ZisjnWwHL._SX522_.jpg", publicId: "" }],
        isFeatured: false,
      },
      {
        name: "Monolith Bookshelf Speaker",
        brand: "HeadVerse",
        description: "Compact bookshelf speaker with room-filling sound and warm copper accents.",
        category: categoryDocs["Speakers"]._id,
        type: "Speaker",
        price: 329.99,
        discountPrice: 0,
        stock: 12,
        colors: ["Walnut"],
        features: ["60W RMS", "Bluetooth 5.0", "Optical Input"],
        images: [{ url: "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800", publicId: "" }],
        isFeatured: true,
      },
      {
        name: "Halcyon On-Ear Classic",
        brand: "HeadVerse",
        description: "Lightweight on-ear headphones with a foldable frame, tuned for warm vocals.",
        category: categoryDocs["Over-Ear"]._id,
        type: "On-Ear",
        price: 119.99,
        discountPrice: 99.99,
        stock: 30,
        colors: ["Cream", "Black"],
        features: ["Foldable Design", "30hr Battery", "3.5mm + Bluetooth"],
        images: [{ url: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800", publicId: "" }],
        isFeatured: false,
      },
    ];
    await Product.insertMany(sample);
    console.log(`${sample.length} sample products created`);
  } else {
    console.log("Products already exist, skipping sample data");
  }
  console.log("Seed complete");
  process.exit(0);
};
run().catch((e) => {
  console.error(e);
  process.exit(1);
});



