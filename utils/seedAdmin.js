import dotenv from "dotenv";
import connectDB from "../config/db.js";
import User from "../models/User.js";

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
        console.log(`Admin user already exists: ${adminEmail}`);
    }

    console.log("Admin seed complete");
    process.exit(0);
};

run().catch((e) => {
    console.error(e);
    process.exit(1);
});