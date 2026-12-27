
const express = require("express");
const router = express.Router();

const {
  getAllSales,
  getSaleById,
  createSale
} = require("../controllers/saleController");

const { protect, authorize } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/", getAllSales);
router.get("/:id", getSaleById);
router.post("/", authorize("Admin", "Manager", "Staff"), createSale);

module.exports = router;
