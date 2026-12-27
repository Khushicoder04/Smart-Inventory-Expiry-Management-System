
const express = require("express");
const router = express.Router();

const { receivePurchase } = require("../controllers/purchaseReceivingController");
const { protect, authorize } = require("../middleware/authMiddleware");

router.post("/:id/receive", protect, authorize("Admin", "Manager"), receivePurchase);

module.exports = router;
