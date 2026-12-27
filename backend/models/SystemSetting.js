
const mongoose = require("mongoose");

const systemSettingSchema = new mongoose.Schema(
  {
    settingKey: {
      type: String,
      default: "sism_global_settings",
      unique: true,
      immutable: true
    },

    business: {
      name: {
        type: String,
        default: "SISM Inventory"
      },
      email: {
        type: String,
        default: ""
      },
      phone: {
        type: String,
        default: ""
      },
      address: {
        type: String,
        default: ""
      },
      currency: {
        type: String,
        enum: ["INR"],
        default: "INR"
      }
    },

    inventory: {
      lowStockThreshold: {
        type: Number,
        default: 10,
        min: 0
      },
      expiryAlertDays: {
        type: Number,
        default: 30,
        min: 1
      },
      enableLowStockAlerts: {
        type: Boolean,
        default: true
      },
      enableExpiryAlerts: {
        type: Boolean,
        default: true
      }
    },

    notifications: {
      emailNotifications: {
        type: Boolean,
        default: false
      },
      stockNotifications: {
        type: Boolean,
        default: true
      },
      expiryNotifications: {
        type: Boolean,
        default: true
      },
      salesNotifications: {
        type: Boolean,
        default: true
      },
      purchaseNotifications: {
        type: Boolean,
        default: true
      }
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  {
    timestamps: true
  }
);

const SystemSetting = mongoose.model(
  "SystemSetting",
  systemSettingSchema
);

module.exports = SystemSetting;
