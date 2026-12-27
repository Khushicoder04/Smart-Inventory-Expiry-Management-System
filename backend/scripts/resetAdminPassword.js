
require("dotenv").config();

const mongoose = require("mongoose");
const dns = require("dns");
const User = require("../models/User");

// Use Google DNS, as configured in the main backend.
dns.setServers(["8.8.8.8", "8.8.4.4"]);

async function resetPassword() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected.");

    const user = await User.findOne({ email: "admin@sism.com" });

    if (!user) {
      console.log("Admin account not found.");
      return;
    }

    user.password = "SISMAdmin@2026";
    user.role = "Admin";

    await user.save();

    console.log("Admin password reset successfully!");
    console.log("Email: admin@sism.com");
  } catch (error) {
    console.error("Password reset failed:", error.message);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

resetPassword();
