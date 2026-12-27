
const mongoose = require("mongoose");

const purchaseItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },

    batchNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: ""
    },

    orderedQuantity: {
      type: Number,
      required: true,
      min: 1
    },

    receivedQuantity: {
      type: Number,
      default: 0,
      min: 0
    },

    purchasePrice: {
      type: Number,
      required: true,
      min: 0
    },

    discount: {
      type: Number,
      default: 0,
      min: 0
    },

    taxRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0
    },

    batch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Batch",
      default: null
    }
  },
  { _id: true }
);

const purchaseSchema = new mongoose.Schema(
  {
    purchaseOrderNumber: {
      type: String,
      required: [true, "Purchase order number is required"],
      unique: true,
      uppercase: true,
      trim: true
    },

    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      required: true
    },

    items: {
      type: [purchaseItemSchema],
      validate: {
        validator: function (items) {
          return items.length > 0;
        },
        message: "A purchase must contain at least one product"
      }
    },

    orderDate: {
      type: Date,
      default: Date.now
    },

    expectedDeliveryDate: {
      type: Date,
      default: null
    },

    actualDeliveryDate: {
      type: Date,
      default: null
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0
    },

    totalDiscount: {
      type: Number,
      default: 0,
      min: 0
    },

    totalTax: {
      type: Number,
      default: 0,
      min: 0
    },

    shippingCharges: {
      type: Number,
      default: 0,
      min: 0
    },

    grandTotal: {
      type: Number,
      required: true,
      min: 0
    },

    paymentStatus: {
      type: String,
      enum: ["Unpaid", "Partially Paid", "Paid", "Refunded"],
      default: "Unpaid"
    },

    amountPaid: {
      type: Number,
      default: 0,
      min: 0
    },

    purchaseStatus: {
      type: String,
      enum: [
        "Draft",
        "Ordered",
        "Partially Received",
        "Received",
        "Cancelled"
      ],
      default: "Draft"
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

purchaseSchema.index({ supplier: 1, orderDate: -1 });
purchaseSchema.index({ purchaseStatus: 1 });

const Purchase = mongoose.model("Purchase", purchaseSchema);

module.exports = Purchase;
