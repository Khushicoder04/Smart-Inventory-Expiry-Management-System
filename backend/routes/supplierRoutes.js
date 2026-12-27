const express = require("express");
const router = express.Router();

const {
  getAllSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier
} = require("../controllers/supplierController");

const { protect, authorize } = require("../middleware/authMiddleware");

router.use(protect);

// All roles can view suppliers
router.get("/", authorize("Admin", "Manager", "Staff"), getAllSuppliers);
router.get("/:id", authorize("Admin", "Manager", "Staff"), getSupplierById);

// Admin and Manager can manage suppliers
router.post("/", authorize("Admin", "Manager"), createSupplier);
router.put("/:id", authorize("Admin", "Manager"), updateSupplier);
router.delete("/:id", authorize("Admin", "Manager"), deleteSupplier);

module.exports = router;