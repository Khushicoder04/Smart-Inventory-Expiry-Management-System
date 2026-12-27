
const mongoose = require("mongoose");

const batchSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product is required"]
    },

    batchNumber: {
      type: String,
      required: [true, "Batch number is required"],
      trim: true,
      uppercase: true
    },

    manufacturingDate: {
      type: Date,
      default: null
    },

    expiryDate: {
      type: Date,
      required: [true, "Expiry date is required"]
    },

    receivedQuantity: {
      type: Number,
      required: true,
      min: 0
    },

    availableQuantity: {
      type: Number,
      required: true,
      min: 0
    },

    reservedQuantity: {
      type: Number,
      default: 0,
      min: 0
    },

    damagedQuantity: {
      type: Number,
      default: 0,
      min: 0
    },

    expiredQuantity: {
      type: Number,
      default: 0,
      min: 0
    },

    purchasePrice: {
      type: Number,
      required: true,
      min: 0
    },

    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      default: null
    },

    purchase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Purchase",
      default: null
    },

    location: {
      type: String,
      trim: true,
      default: "Main Warehouse"
    },

    status: {
      type: String,
      enum: ["Active", "Expired", "Depleted", "Quarantined"],
      default: "Active"
    },

    notes: {
      type: String,
      trim: true,
      default: ""
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

// Efficient product and expiry searches
batchSchema.index({ product: 1, expiryDate: 1 });
batchSchema.index({ expiryDate: 1, status: 1 });

// Prevent duplicate batch numbers for the same product
batchSchema.index(
  { product: 1, batchNumber: 1 },
  { unique: true }
);

// Virtual: quantity available for sale after reservations
batchSchema.virtual("sellableQuantity").get(function () {
  return Math.max(0, this.availableQuantity - this.reservedQuantity);
});

// Virtual: check whether batch has expired
batchSchema.virtual("isExpired").get(function () {
  return this.expiryDate < new Date();
});

// Include virtual fields in responses
batchSchema.set("toJSON", { virtuals: true });
batchSchema.set("toObject", { virtuals: true });

const Batch = mongoose.model("Batch", batchSchema);

module.exports = Batch;
