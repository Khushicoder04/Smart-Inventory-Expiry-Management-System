
const mongoose = require("mongoose");

const saleItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },

    batch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Batch",
      required: true
    },

    quantity: {
      type: Number,
      required: true,
      min: 1
    },

    sellingPrice: {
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
    }
  },
  { _id: true }
);

const saleSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: [true, "Invoice number is required"],
      unique: true,
      uppercase: true,
      trim: true
    },

    customer: {
      name: {
        type: String,
        trim: true,
        default: "Walk-in Customer"
      },

      phone: {
        type: String,
        trim: true,
        default: ""
      },

      email: {
        type: String,
        lowercase: true,
        trim: true,
        default: ""
      }
    },

    items: {
      type: [saleItemSchema],
      validate: {
        validator: function (items) {
          return items.length > 0;
        },
        message: "A sale must contain at least one product"
      }
    },

    saleDate: {
      type: Date,
      default: Date.now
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

    grandTotal: {
      type: Number,
      required: true,
      min: 0
    },

    paymentMethod: {
      type: String,
      enum: ["Cash", "Card", "UPI", "Bank Transfer", "Credit"],
      default: "Cash"
    },

    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Partially Paid", "Refunded"],
      default: "Paid"
    },

   amountPaid: {
  type: Number,
  default: 0,
  min: 0
},

amountReceived: {
  type: Number,
  default: 0,
  min: 0
},

changeReturned: {
  type: Number,
  default: 0,
  min: 0
},

    saleStatus: {
      type: String,
      enum: ["Completed", "Cancelled", "Partially Returned", "Returned"],
      default: "Completed"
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

saleSchema.index({ saleDate: -1 });
saleSchema.index({ saleStatus: 1 });
saleSchema.index({ "customer.phone": 1 });

const Sale = mongoose.model("Sale", saleSchema);

module.exports = Sale;
