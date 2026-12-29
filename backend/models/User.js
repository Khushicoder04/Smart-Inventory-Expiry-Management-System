
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    // Basic user information
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 60,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },

    // Local or Google authentication
    authProvider: {
      type: String,
      enum: ["local", "google"],
      default: "local",
    },

    googleId: {
      type: String,
      sparse: true,
      unique: true,
    },

    // Password is required only for local accounts
    password: {
      type: String,
      required: function () {
        return this.authProvider === "local";
      },
      minlength: 8,
      select: false,
    },

    // User role
    role: {
      type: String,
      enum: ["Admin", "Manager", "Staff"],
      default: "Staff",
    },

    // Profile information
    phone: {
      type: String,
      trim: true,
      default: "",
    },

    profileImage: {
      type: String,
      default: "",
    },

    // Account status
    isActive: {
      type: Boolean,
      default: true,
    },

    // Legacy password reset fields
    passwordResetToken: {
      type: String,
      default: undefined,
      select: false,
    },

    passwordResetExpires: {
      type: Date,
      default: undefined,
      select: false,
    },

    // Email OTP password reset fields
    passwordResetOtpHash: {
      type: String,
      default: undefined,
      select: false,
    },

    passwordResetOtpExpires: {
      type: Date,
      default: undefined,
      select: false,
    },

    passwordResetOtpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },

    passwordResetOtpLastSentAt: {
      type: Date,
      default: undefined,
      select: false,
    },

    // Temporary token after successful OTP verification
    passwordResetVerifiedTokenHash: {
      type: String,
      default: undefined,
      select: false,
    },

    passwordResetVerifiedTokenExpires: {
      type: Date,
      default: undefined,
      select: false,
    },

    // Login information
    lastLogin: {
      type: Date,
      default: null,
    },

    // User creation information
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password") || !this.password) return;

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare entered password with stored hashed password
userSchema.methods.comparePassword = async function (enteredPassword) {
  if (!this.password) return false;

  return bcrypt.compare(enteredPassword, this.password);
};

// Remove sensitive information from JSON responses
userSchema.set("toJSON", {
  transform: function (doc, ret) {
    delete ret.password;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;

    delete ret.passwordResetOtpHash;
    delete ret.passwordResetOtpExpires;
    delete ret.passwordResetOtpAttempts;
    delete ret.passwordResetOtpLastSentAt;

    delete ret.passwordResetVerifiedTokenHash;
    delete ret.passwordResetVerifiedTokenExpires;

    delete ret.__v;

    return ret;
  },
});

const User = mongoose.model("User", userSchema);

module.exports = User;
