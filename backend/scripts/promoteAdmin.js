
require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

const promoteAdmin = async () => {
  try {
    const email = process.argv[2];

    if (!email) {
      throw new Error(
        "Please provide an email: npm run make-admin -- admin@example.com"
      );
    }

    await connectDB();

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user) {
      throw new Error("User not found. Register the account first.");
    }

    user.role = "Admin";
    await user.save();

    console.log("--------------------------------");
    console.log("Admin account initialized!");
    console.log("Name:", user.name);
    console.log("Email:", user.email);
    console.log("Role:", user.role);
    console.log("--------------------------------");
  } catch (error) {
    console.error("Admin initialization failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

promoteAdmin();
