
const Product = require("../models/Product");
const Batch = require("../models/Batch");
const Sale = require("../models/Sale");
const StockMovement = require("../models/StockMovement");

const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const next30Days = new Date();
    next30Days.setDate(now.getDate() + 30);

    const [
      totalProducts,
      inventory,
      expiredBatches,
      expiringBatches,
      recentSales,
      recentMovements,
      salesSummary
    ] = await Promise.all([
      Product.countDocuments({ isActive: true }),

      Batch.aggregate([
        {
          $group: {
            _id: "$product",
            totalStock: { $sum: "$availableQuantity" }
          }
        },
        {
          $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "product"
          }
        },
        { $unwind: "$product" },
        { $match: { "product.isActive": true } },
        {
          $project: {
            totalStock: 1,
            reorderLevel: "$product.reorderLevel",
            name: "$product.name",
            sku: "$product.sku"
          }
        }
      ]),

      Batch.find({
        expiryDate: { $lt: now },
        availableQuantity: { $gt: 0 }
      })
        .populate("product", "name sku")
        .sort({ expiryDate: 1 })
        .limit(10),

      Batch.find({
        expiryDate: { $gte: now, $lte: next30Days },
        availableQuantity: { $gt: 0 },
        status: "Active"
      })
        .populate("product", "name sku")
        .sort({ expiryDate: 1 })
        .limit(10),

      Sale.find({ saleStatus: "Completed" })
        .populate("createdBy", "name")
        .sort({ saleDate: -1 })
        .limit(5),

      StockMovement.find()
        .populate("product", "name sku")
        .populate("performedBy", "name")
        .sort({ movementDate: -1 })
        .limit(8),

      Sale.aggregate([
        {
          $match: {
            saleStatus: "Completed",
            saleDate: {
              $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6),
              $lte: now
            }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: "$saleDate" },
              month: { $month: "$saleDate" },
              day: { $dayOfMonth: "$saleDate" }
            },
            revenue: { $sum: "$grandTotal" },
            salesCount: { $sum: 1 }
          }
        },
        { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } }
      ])
    ]);

    const totalStock = inventory.reduce(
      (sum, item) => sum + item.totalStock,
      0
    );

    const lowStockProducts = inventory.filter(
      item => item.totalStock <= item.reorderLevel
    );

    const outOfStockProducts = inventory.filter(
      item => item.totalStock <= 0
    );

    const totalRevenue = salesSummary.reduce(
      (sum, item) => sum + item.revenue,
      0
    );

    const totalSales = salesSummary.reduce(
      (sum, item) => sum + item.salesCount,
      0
    );

    return res.json({
      success: true,
      stats: {
        totalProducts,
        totalStock,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
        expiredBatchCount: expiredBatches.length,
        expiringBatchCount: expiringBatches.length,
        totalRevenue,
        totalSales
      },
      lowStockProducts,
      expiredBatches,
      expiringBatches,
      recentSales,
      recentMovements,
      salesSummary
    });

  } catch (error) {
    console.error("Dashboard Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load dashboard statistics"
    });
  }
};

module.exports = { getDashboardStats };
