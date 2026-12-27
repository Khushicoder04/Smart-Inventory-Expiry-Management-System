
const express = require("express");

const router = express.Router();

const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
} = require("../controllers/userController");

const {
  protect,
  authorize
} = require("../middleware/authMiddleware");

// All user management routes require Admin authentication
router.use(protect, authorize("Admin"));

// Get all users
router.get("/", getAllUsers);

// Create user
router.post("/", createUser);

// Get individual user
router.get("/:id", getUserById);

// Update user
router.put("/:id", updateUser);

// Delete user
router.delete("/:id", deleteUser);

module.exports = router;
