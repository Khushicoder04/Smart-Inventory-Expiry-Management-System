const express = require("express");
const router = express.Router();

const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
} = require("../controllers/productController");

const { protect, authorize } = require("../middleware/authMiddleware");

// All product routes require authentication
router.use(protect);

// All roles can view products
router.get("/", authorize("Admin", "Manager", "Staff"), getAllProducts);
router.get("/:id", authorize("Admin", "Manager", "Staff"), getProductById);

// Admin and Manager can manage products
router.post("/", authorize("Admin", "Manager"), createProduct);
router.put("/:id", authorize("Admin", "Manager"), updateProduct);
router.delete("/:id", authorize("Admin", "Manager"), deleteProduct);

module.exports = router;