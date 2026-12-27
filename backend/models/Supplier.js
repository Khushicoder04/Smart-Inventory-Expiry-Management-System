
const mongoose = require("mongoose");

const supplierSchema = new mongoose.Schema(
  {
    supplierCode: {
      type: String,
      required: [true, "Supplier code is required"],
      unique: true,
      uppercase: true,
      trim: true
    },
    name: {
      type: String,
      required: [true, "Supplier name is required"],
      trim: true,
      maxlength: 120
    },
    companyName: { type: String, trim: true, default: "" },
    contactPerson: { type: String, trim: true, default: "" },
    email: { type: String, lowercase: true, trim: true, default: "" },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true
    },
    alternatePhone: { type: String, trim: true, default: "" },
    address: {
      street: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      postalCode: { type: String, default: "" },
      country: { type: String, default: "India" }
    },
    gstNumber: { type: String, uppercase: true, trim: true, default: "" },
    paymentTerms: {
      type: String,
      enum: [
        "Immediate",
        "7 Days", "15 Days", "30 Days", "45 Days", "60 Days",
        "Net 7", "Net 15", "Net 30", "Net 45", "Net 60"
      ],
      default: "Immediate"
    },
    outstandingBalance: { type: Number, default: 0, min: 0 },
    notes: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

supplierSchema.index({ name: 1 });
supplierSchema.index({ phone: 1 });

module.exports = mongoose.model("Supplier", supplierSchema);
