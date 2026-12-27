
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Notification title is required"],
      trim: true,
      maxlength: 150
    },

    message: {
      type: String,
      required: [true, "Notification message is required"],
      trim: true,
      maxlength: 1000
    },

    type: {
      type: String,
      enum: [
        "Expiry Warning",
        "Expired Product",
        "Low Stock",
        "Out of Stock",
        "Purchase",
        "Sale",
        "Return",
        "Damage",
        "System"
      ],
      required: true
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      default: "Medium"
    },

    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    targetRole: {
      type: String,
      enum: ["Admin", "Manager", "Staff"],
      default: null
    },

    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null
    },

    batch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Batch",
      default: null
    },

    referenceModel: {
      type: String,
      enum: ["Purchase", "Sale", "Return", "StockMovement"],
      default: undefined
    },

    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      refPath: "referenceModel"
    },

    isRead: {
      type: Boolean,
      default: false
    },

    readAt: {
      type: Date,
      default: null
    },

    actionUrl: {
      type: String,
      default: ""
    },

    expiresAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Efficient notification filtering
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ targetRole: 1, createdAt: -1 });
notificationSchema.index({ type: 1, priority: 1 });

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

module.exports = Notification;
