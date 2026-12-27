const express = require("express");

const router = express.Router();

const {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory
} = require("../controllers/categoryController");

const {
  protect,
  authorize
} = require("../middleware/authMiddleware");

// All category routes require authentication
router.use(protect);

// Admin and Manager can view categories
router.get("/", authorize("Admin", "Manager", "Staff"), getAllCategories);

// Admin and Manager can create, update and delete categories
router.post("/", authorize("Admin", "Manager"), createCategory);
router.put("/:id", authorize("Admin", "Manager"), updateCategory);
router.delete("/:id", authorize("Admin", "Manager"), deleteCategory);

module.exports = router;