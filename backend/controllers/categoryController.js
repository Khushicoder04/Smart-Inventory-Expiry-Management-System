
const Category = require("../models/Category");
const Product = require("../models/Product");

// Get all categories
const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find()
      .populate("parentCategory", "name")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: categories.length,
      categories
    });
  } catch (error) {
    console.error("Get Categories Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch categories"
    });
  }
};

// Create category or subcategory
const createCategory = async (req, res) => {
  try {
    const {
      name,
      description,
      parentCategory,
      color
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required"
      });
    }

    if (parentCategory) {
      const parent = await Category.findById(parentCategory);

      if (!parent) {
        return res.status(404).json({
          success: false,
          message: "Parent category not found"
        });
      }

      if (parent.parentCategory) {
        return res.status(400).json({
          success: false,
          message: "Nested subcategories are not supported"
        });
      }
    }

    const category = await Category.create({
      name: name.trim(),
      description,
      parentCategory: parentCategory || null,
      color,
      createdBy: req.user.id
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      category
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This category already exists under the selected parent"
      });
    }

    console.error("Create Category Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create category"
    });
  }
};

// Update category
const updateCategory = async (req, res) => {
  try {
    const { name, description, color, isActive } = req.body;

    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found"
      });
    }

    if (name !== undefined) category.name = name.trim();
    if (description !== undefined) category.description = description;
    if (color !== undefined) category.color = color;

    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false"
        });
      }

      category.isActive = isActive;
    }

    await category.save();

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      category
    });
  } catch (error) {
    console.error("Update Category Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update category"
    });
  }
};

// Delete category
const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found"
      });
    }

    const [productCount, childCount] = await Promise.all([
      Product.countDocuments({ category: category._id }),
      Category.countDocuments({ parentCategory: category._id })
    ]);

    if (productCount > 0 || childCount > 0) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete a category containing products or subcategories"
      });
    }

    await category.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully"
    });
  } catch (error) {
    console.error("Delete Category Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete category"
    });
  }
};

module.exports = {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory
};
