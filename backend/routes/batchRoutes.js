const express = require("express");
const router = express.Router();

const {
  getAllBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch,
  getExpirySummary
} = require("../controllers/batchController");

const { protect, authorize } = require("../middleware/authMiddleware");

router.use(protect);

// All roles can view batches and expiry information
router.get("/", authorize("Admin", "Manager", "Staff"), getAllBatches);

// IMPORTANT: Keep this before /:id
router.get(
  "/expiry/summary",
  authorize("Admin", "Manager", "Staff"),
  getExpirySummary
);

router.get("/:id", authorize("Admin", "Manager", "Staff"), getBatchById);

// Admin and Manager can manage batches
router.post("/", authorize("Admin", "Manager"), createBatch);
router.put("/:id", authorize("Admin", "Manager"), updateBatch);
router.delete("/:id", authorize("Admin"), deleteBatch);

module.exports = router;