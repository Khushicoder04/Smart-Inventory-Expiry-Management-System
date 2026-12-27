
const SystemSetting = require("../models/SystemSetting");

const DEFAULT_SETTINGS = {
  business: {
    name: "SISM Inventory",
    email: "",
    phone: "",
    address: "",
    currency: "INR"
  },
  inventory: {
    lowStockThreshold: 10,
    expiryAlertDays: 30,
    enableLowStockAlerts: true,
    enableExpiryAlerts: true
  },
  notifications: {
    emailNotifications: false,
    stockNotifications: true,
    expiryNotifications: true,
    salesNotifications: true,
    purchaseNotifications: true
  }
};

// Get system settings
const getSystemSettings = async (req, res) => {
  try {
    let settings = await SystemSetting.findOne({
      settingKey: "sism_global_settings"
    });

    if (!settings) {
      settings = await SystemSetting.create({
        ...DEFAULT_SETTINGS,
        updatedBy: req.user.id
      });
    }

    return res.status(200).json({
      success: true,
      settings
    });
  } catch (error) {
    console.error("Get System Settings Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch system settings"
    });
  }
};

// Update system settings
const updateSystemSettings = async (req, res) => {
  try {
    const { business, inventory, notifications } = req.body;

    if (
      !business ||
      !inventory ||
      !notifications ||
      typeof business !== "object" ||
      typeof inventory !== "object" ||
      typeof notifications !== "object" ||
      Array.isArray(business) ||
      Array.isArray(inventory) ||
      Array.isArray(notifications)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid business, inventory and notification settings are required"
      });
    }

    if (
      !business.name ||
      typeof business.name !== "string" ||
      !business.name.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Business name is required"
      });
    }

    if (
      business.email &&
      !/^\S+@\S+\.\S+$/.test(business.email)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid business email"
      });
    }

    const threshold = Number(inventory.lowStockThreshold);
    const expiryDays = Number(inventory.expiryAlertDays);

    if (
      !Number.isInteger(threshold) ||
      threshold < 0 ||
      !Number.isInteger(expiryDays) ||
      expiryDays < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid inventory threshold or expiry alert days"
      });
    }

    const booleanFields = [
      inventory.enableLowStockAlerts,
      inventory.enableExpiryAlerts,
      notifications.emailNotifications,
      notifications.stockNotifications,
      notifications.expiryNotifications,
      notifications.salesNotifications,
      notifications.purchaseNotifications
    ];

    if (!booleanFields.every((value) => typeof value === "boolean")) {
      return res.status(400).json({
        success: false,
        message: "All notification and alert settings must be true or false"
      });
    }

    const settings = await SystemSetting.findOneAndUpdate(
      { settingKey: "sism_global_settings" },
      {
        $set: {
          business: {
            name: business.name.trim(),
            email: business.email?.trim() || "",
            phone: business.phone?.trim() || "",
            address: business.address?.trim() || "",
            currency: "INR"
          },
          inventory: {
            lowStockThreshold: threshold,
            expiryAlertDays: expiryDays,
            enableLowStockAlerts: inventory.enableLowStockAlerts,
            enableExpiryAlerts: inventory.enableExpiryAlerts
          },
          notifications: {
            emailNotifications: notifications.emailNotifications,
            stockNotifications: notifications.stockNotifications,
            expiryNotifications: notifications.expiryNotifications,
            salesNotifications: notifications.salesNotifications,
            purchaseNotifications: notifications.purchaseNotifications
          },
          updatedBy: req.user.id
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    return res.status(200).json({
      success: true,
      message: "System settings saved successfully",
      settings
    });
  } catch (error) {
    console.error("Update System Settings Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save system settings"
    });
  }
};

module.exports = {
  getSystemSettings,
  updateSystemSettings
};
