
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: 120
    },

    sku: {
      type: String,
      required: [true, "SKU is required"],
      unique: true,
      uppercase: true,
      trim: true
    },

    barcode: {
      type: String,
      unique: true,
      sparse: true,
      trim: true
    },

    description: {
      type: String,
      trim: true,
      default: ""
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required"]
    },

    subcategory: {
      type: String,
      trim: true,
      default: ""
    },

    brand: {
      type: String,
      trim: true,
      default: ""
    },

    unit: {
      type: String,
      enum: [
        "Piece",
        "Box",
        "Packet",
        "Kg",
        "Gram",
        "Liter",
        "Milliliter",
        "Bottle",
        "Dozen",
        "Meter",
        "Other"
      ],
      default: "Piece"
    },

    purchasePrice: {
      type: Number,
      required: true,
      min: 0
    },

    sellingPrice: {
      type: Number,
      required: true,
      min: 0
    },

    taxRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },

    minStockLevel: {
      type: Number,
      default: 10,
      min: 0
    },

    maxStockLevel: {
      type: Number,
      default: 1000,
      min: 0
    },

    reorderLevel: {
      type: Number,
      default: 10,
      min: 0
    },

    image: {
      type: String,
      default: ""
    },

    isBatchTracked: {
      type: Boolean,
      default: true
    },

    isActive: {
      type: Boolean,
      default: true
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

// Search optimization
productSchema.index({
  name: "text",
  sku: "text",
  description: "text"
});

productSchema.index({ category: 1, isActive: 1 });

const Product = mongoose.model("Product", productSchema);

module.exports = Product;
