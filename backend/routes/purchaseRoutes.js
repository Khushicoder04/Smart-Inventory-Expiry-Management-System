const express = require("express");
const router = express.Router();

const {
  getAllPurchases,
  getPurchaseById,
  createPurchase,
  updatePurchase
} = require("../controllers/purchaseController");

const { protect, authorize } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/", authorize("Admin", "Manager", "Staff"), getAllPurchases);
router.get("/:id", authorize("Admin", "Manager", "Staff"), getPurchaseById);

router.post("/", authorize("Admin", "Manager"), createPurchase);
router.put("/:id", authorize("Admin", "Manager"), updatePurchase);

module.exports = router;