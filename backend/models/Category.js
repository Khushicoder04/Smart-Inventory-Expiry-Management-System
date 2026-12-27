
const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      maxlength: 80
    },

    description: {
      type: String,
      trim: true,
      default: ""
    },

    parentCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null
    },

    image: {
      type: String,
      default: ""
    },

    color: {
      type: String,
      default: "#64748b"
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

// Prevent duplicate category names under the same parent
categorySchema.index(
  { name: 1, parentCategory: 1 },
  { unique: true }
);

const Category = mongoose.model("Category", categorySchema);

module.exports = Category;
