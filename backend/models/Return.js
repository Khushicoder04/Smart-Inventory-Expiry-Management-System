
const mongoose = require("mongoose");

const returnItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },

    batch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Batch",
      default: null
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.01
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },

    reason: {
      type: String,
      enum: [
        "Defective",
        "Damaged",
        "Expired",
        "Wrong Product",
        "Quality Issue",
        "Customer Changed Mind",
        "Other"
      ],
      default: "Other"
    },

    condition: {
      type: String,
      enum: ["Good", "Damaged", "Expired", "Unusable"],
      default: "Good"
    },

    restock: {
      type: Boolean,
      default: false
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0
    },

    notes: {
      type: String,
      trim: true,
      default: ""
    }
  },
  { _id: true }
);

const returnSchema = new mongoose.Schema(
  {
    returnNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },

    returnType: {
      type: String,
      enum: ["Customer", "Supplier"],
      required: true
    },

    sale: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sale",
      default: null
    },

    purchase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Purchase",
      default: null
    },

    customer: {
      name: { type: String, trim: true, default: "" },
      phone: { type: String, trim: true, default: "" }
    },

    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      default: null
    },

    items: {
      type: [returnItemSchema],
      required: true,
      validate: {
        validator: function (items) {
          return items.length > 0;
        },
        message: "At least one return item is required"
      }
    },

    returnDate: {
      type: Date,
      default: Date.now
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },

    refundAmount: {
      type: Number,
      default: 0,
      min: 0
    },

    refundMethod: {
      type: String,
      enum: ["Cash", "Card", "UPI", "Bank Transfer", "Credit", "None"],
      default: "None"
    },

    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected", "Completed"],
      default: "Pending"
    },

    stockRestored: {
      type: Boolean,
      default: false
    },

    reason: {
      type: String,
      trim: true,
      default: ""
    },

    notes: {
      type: String,
      trim: true,
      default: ""
    },

    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

// Return search and reporting indexes
returnSchema.index({ returnDate: -1 });
returnSchema.index({ returnType: 1, status: 1 });
returnSchema.index({ sale: 1 });
returnSchema.index({ purchase: 1 });

const Return = mongoose.model("Return", returnSchema);

module.exports = Return;
