
const mongoose = require("mongoose");

const stockMovementSchema = new mongoose.Schema(
  {
    movementId: {
      type: String,
      required: [true, "Movement ID is required"],
      unique: true,
      uppercase: true,
      trim: true
    },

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

    movementType: {
      type: String,
      enum: [
        "Purchase",
        "Sale",
        "Adjustment",
        "Return",
        "Damage",
        "Expiry",
        "Transfer",
        "Supplier Return"
      ],
      required: true
    },

    quantity: {
      type: Number,
      required: true,
      min: 0.01
    },

    direction: {
      type: String,
      enum: ["IN", "OUT"],
      required: true
    },

    previousQuantity: {
      type: Number,
      required: true,
      min: 0
    },

    newQuantity: {
      type: Number,
      required: true,
      min: 0
    },

    referenceModel: {
      type: String,
      enum: ["Purchase", "Sale", "Return", "Manual", "Other"],
      default: "Other"
    },

    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      refPath: "referenceModel"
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

    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    movementDate: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Product movement history
stockMovementSchema.index({ product: 1, movementDate: -1 });

// Batch movement history
stockMovementSchema.index({ batch: 1, movementDate: -1 });

// Filter by movement type
stockMovementSchema.index({ movementType: 1, movementDate: -1 });

const StockMovement = mongoose.model(
  "StockMovement",
  stockMovementSchema
);

module.exports = StockMovement;
