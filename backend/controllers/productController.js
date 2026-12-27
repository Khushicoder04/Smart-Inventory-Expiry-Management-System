
const Product = require("../models/Product");
const Category = require("../models/Category");
const Batch = require("../models/Batch");

// Attach available batch stock to products
const attachStock = async (products) => {
  const productIds = products.map((product) => product._id);

  const stockData = await Batch.aggregate([
    {
      $match: {
        product: { $in: productIds }
      }
    },
    {
      $group: {
        _id: "$product",
        stock: { $sum: "$availableQuantity" }
      }
    }
  ]);

  const stockMap = new Map(
    stockData.map((item) => [item._id.toString(), item.stock])
  );

  return products.map((product) => {
    const item = product.toObject();
    item.stock = stockMap.get(product._id.toString()) || 0;
    return item;
  });
};

// Get all products
const getAllProducts = async (req, res) => {
  try {
    const {
      search,
      category,
      status,
      page = 1,
      limit = 20
    } = req.query;

    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
        { barcode: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } }
      ];
    }

    if (category) filter.category = category;
    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("category", "name")
        .populate("createdBy", "name email")
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),

      Product.countDocuments(filter)
    ]);

    const productsWithStock = await attachStock(products);

    return res.status(200).json({
      success: true,
      total,
      page: pageNumber,
      pages: Math.ceil(total / pageSize),
      products: productsWithStock
    });
  } catch (error) {
    console.error("Get Products Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch products"
    });
  }
};

// Get single product
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("category", "name")
      .populate("createdBy", "name email");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    const [productWithStock] = await attachStock([product]);

    return res.status(200).json({
      success: true,
      product: productWithStock
    });
  } catch (error) {
    console.error("Get Product Error:", error);

    return res.status(400).json({
      success: false,
      message: "Invalid product ID"
    });
  }
};

// Create product
const createProduct = async (req, res) => {
  try {
    const {
      name,
      sku,
      barcode,
      category,
      subcategory,
      brand,
      unit,
      purchasePrice,
      sellingPrice,
      taxRate,
      minStockLevel,
      maxStockLevel,
      reorderLevel,
      image,
      isBatchTracked
    } = req.body;

    if (!name?.trim() || !sku?.trim() || !category) {
      return res.status(400).json({
        success: false,
        message: "Product name, SKU and category are required"
      });
    }

    const categoryExists = await Category.findById(category);

    if (!categoryExists || !categoryExists.isActive) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid active category"
      });
    }

    const product = await Product.create({
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      barcode,
      category,
      subcategory,
      brand,
      unit,
      purchasePrice,
      sellingPrice,
      taxRate,
      minStockLevel,
      maxStockLevel,
      reorderLevel,
      image,
      isBatchTracked,
      createdBy: req.user.id
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product: {
        ...product.toObject(),
        stock: 0
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "SKU or barcode already exists"
      });
    }

    console.error("Create Product Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create product"
    });
  }
};

// Update product
const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    const allowedFields = [
      "name",
      "sku",
      "barcode",
      "category",
      "subcategory",
      "brand",
      "unit",
      "purchasePrice",
      "sellingPrice",
      "taxRate",
      "minStockLevel",
      "maxStockLevel",
      "reorderLevel",
      "image",
      "isBatchTracked",
      "isActive"
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    }

    if (product.name) product.name = product.name.trim();
    if (product.sku) product.sku = product.sku.trim().toUpperCase();

    if (req.body.category) {
      const categoryExists = await Category.findById(req.body.category);

      if (!categoryExists || !categoryExists.isActive) {
        return res.status(400).json({
          success: false,
          message: "Please select a valid active category"
        });
      }
    }

    await product.save();

    const [productWithStock] = await attachStock([product]);

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product: productWithStock
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "SKU or barcode already exists"
      });
    }

    console.error("Update Product Error:", error);

    return res.status(400).json({
      success: false,
      message: "Unable to update product"
    });
  }
};

// Delete product
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    const batchExists = await Batch.exists({ product: product._id });

    if (batchExists) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete a product that has inventory batches"
      });
    }

    await product.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully"
    });
  } catch (error) {
    console.error("Delete Product Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete product"
    });
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};
