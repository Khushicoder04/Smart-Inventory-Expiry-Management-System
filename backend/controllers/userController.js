
const User = require("../models/User");

// Check whether removing an Admin would leave no active Admin
const isLastActiveAdmin = async (user) => {
  if (user.role !== "Admin" || !user.isActive) {
    return false;
  }

  const activeAdminCount = await User.countDocuments({
    role: "Admin",
    isActive: true
  });

  return activeAdminCount <= 1;
};

// Get all users
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    console.error("Get Users Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch users"
    });
  }
};

// Get single user
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch user"
    });
  }
};

// Create a new user
const createUser = async (req, res) => {
  try {
    const { name, email, password, phone, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    const allowedRoles = ["Admin", "Manager", "Staff"];

    if (role && !allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role"
      });
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      phone,
      role: role || "Staff",
      createdBy: req.user.id
    });

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      user
    });
  } catch (error) {
    console.error("Create User Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create user"
    });
  }
};

// Update user
const updateUser = async (req, res) => {
  try {
    const { name, email, phone, role, isActive } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;

    if (email !== undefined) {
      const normalizedEmail = email.trim().toLowerCase();

      const duplicate = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id }
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Email already registered"
        });
      }

      user.email = normalizedEmail;
    }

    if (role !== undefined) {
      if (!["Admin", "Manager", "Staff"].includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Invalid user role"
        });
      }

      if (
        user._id.toString() === req.user.id.toString() &&
        role !== "Admin"
      ) {
        return res.status(400).json({
          success: false,
          message: "You cannot remove your own Admin role"
        });
      }

      user.role = role;
    }

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false"
        });
      }

      if (
        user._id.toString() === req.user.id.toString() &&
        !isActive
      ) {
        return res.status(400).json({
          success: false,
          message: "You cannot deactivate your own account"
        });
      }

      user.isActive = isActive;
    }

    // Protect the last active Admin
    if (
      await isLastActiveAdmin({
        role: user.role,
        isActive: user.isActive
      })
    ) {
      return res.status(400).json({
        success: false,
        message: "At least one active Admin must remain"
      });
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      user
    });
  } catch (error) {
    console.error("Update User Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update user"
    });
  }
};

// Delete user
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    if (user._id.toString() === req.user.id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own account"
      });
    }

    if (await isLastActiveAdmin(user)) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete the last active Admin"
      });
    }

    await user.deleteOne();

    return res.status(200).json({
      success: true,
      message: "User deleted successfully"
    });
  } catch (error) {
    console.error("Delete User Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete user"
    });
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
};
