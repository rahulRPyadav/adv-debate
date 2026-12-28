import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

dotenv.config();

const createAdmin = async () => {
  try {
    await connectDB();

    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL
      ?.trim()
      .toLowerCase();

    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password || password.length < 12) {
      throw new Error(
        "Admin credentials missing or password too short"
      );
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      console.log("Account already exists:", email);
      return;
    }

    await User.create({
      name,
      email,
      password,
      role: "admin",
    });

    console.log("Admin created successfully");
    console.log("Email:", email);

  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();