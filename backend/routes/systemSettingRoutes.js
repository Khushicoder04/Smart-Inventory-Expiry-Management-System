
const express = require("express");

const router = express.Router();

const {
  getSystemSettings,
  updateSystemSettings
} = require("../controllers/systemSettingController");

const {
  protect,
  authorize
} = require("../middleware/authMiddleware");

// All system settings require Admin authentication
router.use(protect, authorize("Admin"));

router.get("/", getSystemSettings);
router.put("/", updateSystemSettings);

module.exports = router;
