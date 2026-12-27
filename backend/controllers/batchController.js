const Batch = require("../models/Batch");
const Product = require("../models/Product");
const Supplier = require("../models/Supplier");

// Get all batches
// Get all batches with expiry filters
const getAllBatches = async (req, res) => {
  try {
    const {
      search,
      product,
      supplier,
      status,
      expiry,
      page = 1,
      limit = 20
    } = req.query;

    const filter = {};

    if (product) filter.product = product;
    if (supplier) filter.supplier = supplier;
    if (status) filter.status = status;

    if (search) {
      filter.batchNumber = { $regex: search, $options: "i" };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sevenDays = new Date(today);
    sevenDays.setDate(sevenDays.getDate() + 7);

    const thirtyDays = new Date(today);
    thirtyDays.setDate(thirtyDays.getDate() + 30);

    // Expiry filters
    if (expiry === "expired") {
      filter.expiryDate = { $lt: today };
    } else if (expiry === "critical") {
      filter.expiryDate = {
        $gte: today,
        $lte: sevenDays
      };
      filter.availableQuantity = { $gt: 0 };
    } else if (expiry === "upcoming") {
      filter.expiryDate = {
        $gt: sevenDays,
        $lte: thirtyDays
      };
      filter.availableQuantity = { $gt: 0 };
    } else if (expiry === "expiring") {
      filter.expiryDate = {
        $gte: today,
        $lte: thirtyDays
      };
      filter.availableQuantity = { $gt: 0 };
    } else if (expiry === "safe") {
      filter.expiryDate = { $gt: thirtyDays };
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

    const [batches, total] = await Promise.all([
      Batch.find(filter)
        .populate("product", "name sku")
        .populate("supplier", "name companyName")
        .sort({ expiryDate: 1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),

      Batch.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: pageNumber,
      pages: Math.ceil(total / pageSize),
      batches
    });
  } catch (error) {
    console.error("Get Batches Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch batches"
    });
  }
};

// Get expiry dashboard summary
const getExpirySummary = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sevenDays = new Date(today);
    sevenDays.setDate(sevenDays.getDate() + 7);

    const thirtyDays = new Date(today);
    thirtyDays.setDate(thirtyDays.getDate() + 30);

    const summary = await Batch.aggregate([
      {
        $match: {
          availableQuantity: { $gt: 0 },
          expiryDate: { $exists: true, $ne: null }
        }
      },
      {
        $facet: {
          expired: [
            { $match: { expiryDate: { $lt: today } } },
            {
              $group: {
                _id: null,
                batches: { $sum: 1 },
                quantity: { $sum: "$availableQuantity" }
              }
            }
          ],
          critical: [
            {
              $match: {
                expiryDate: { $gte: today, $lte: sevenDays }
              }
            },
            {
              $group: {
                _id: null,
                batches: { $sum: 1 },
                quantity: { $sum: "$availableQuantity" }
              }
            }
          ],
          upcoming: [
            {
              $match: {
                expiryDate: { $gt: sevenDays, $lte: thirtyDays }
              }
            },
            {
              $group: {
                _id: null,
                batches: { $sum: 1 },
                quantity: { $sum: "$availableQuantity" }
              }
            }
          ],
          safe: [
            { $match: { expiryDate: { $gt: thirtyDays } } },
            {
              $group: {
                _id: null,
                batches: { $sum: 1 },
                quantity: { $sum: "$availableQuantity" }
              }
            }
          ]
        }
      }
    ]);

    const result = summary[0] || {};

    const format = (items) => ({
      batches: items[0]?.batches || 0,
      quantity: items[0]?.quantity || 0
    });

    return res.status(200).json({
      success: true,
      summary: {
        expired: format(result.expired || []),
        critical: format(result.critical || []),
        upcoming: format(result.upcoming || []),
        safe: format(result.safe || [])
      }
    });
  } catch (error) {
    console.error("Expiry Summary Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch expiry summary"
    });
  }
};

// Get batch by ID
const getBatchById = async (req, res) => {
  try {
    const batch = await Batch.findById(req.params.id)
      .populate("product", "name sku")
      .populate("supplier", "name companyName")
      .populate("purchase", "purchaseOrderNumber");

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found"
      });
    }

    return res.status(200).json({
      success: true,
      batch
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid batch ID"
    });
  }
};

// Create batch
const createBatch = async (req, res) => {
  try {
    const {
      product,
      batchNumber,
      manufacturingDate,
      expiryDate,
      receivedQuantity,
      purchasePrice,
      supplier,
      location,
      notes
    } = req.body;

    if (!product || !batchNumber?.trim() || !receivedQuantity) {
      return res.status(400).json({
        success: false,
        message: "Product, batch number and received quantity are required"
      });
    }

    if (Number(receivedQuantity) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Received quantity must be greater than zero"
      });
    }

    const productExists = await Product.findById(product);

    if (!productExists) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    if (supplier) {
      const supplierExists = await Supplier.findById(supplier);

      if (!supplierExists || !supplierExists.isActive) {
        return res.status(400).json({
          success: false,
          message: "Please select a valid active supplier"
        });
      }
    }

    if (manufacturingDate && expiryDate &&
        new Date(expiryDate) <= new Date(manufacturingDate)) {
      return res.status(400).json({
        success: false,
        message: "Expiry date must be after manufacturing date"
      });
    }

    const batch = await Batch.create({
      product,
      batchNumber: batchNumber.trim(),
      manufacturingDate,
      expiryDate,
      receivedQuantity,
      availableQuantity: receivedQuantity,
      purchasePrice,
      supplier,
      location,
      notes,
      createdBy: req.user.id
    });

    return res.status(201).json({
      success: true,
      message: "Batch created successfully",
      batch
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This batch number already exists for the product"
      });
    }

    console.error("Create Batch Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create batch"
    });
  }
};

// Update batch details
const updateBatch = async (req, res) => {
  try {
    const batch = await Batch.findById(req.params.id);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found"
      });
    }

    // Quantity changes must use stock adjustment operations.
    const allowedFields = [
      "batchNumber",
      "manufacturingDate",
      "expiryDate",
      "purchasePrice",
      "supplier",
      "location",
      "notes"
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        batch[field] = req.body[field];
      }
    }

    if (batch.batchNumber) {
      batch.batchNumber = batch.batchNumber.trim();
    }

    if (
      batch.manufacturingDate &&
      batch.expiryDate &&
      new Date(batch.expiryDate) <= new Date(batch.manufacturingDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Expiry date must be after manufacturing date"
      });
    }

    await batch.save();

    return res.status(200).json({
      success: true,
      message: "Batch updated successfully",
      batch
    });
  } catch (error) {
    console.error("Update Batch Error:", error);

    return res.status(400).json({
      success: false,
      message: "Unable to update batch"
    });
  }
};

// Delete batch
const deleteBatch = async (req, res) => {
  try {
    const batch = await Batch.findById(req.params.id);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found"
      });
    }

    if (
      batch.availableQuantity !== batch.receivedQuantity ||
      batch.reservedQuantity > 0 ||
      batch.damagedQuantity > 0 ||
      batch.expiredQuantity > 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete a batch with recorded stock movements"
      });
    }

    await batch.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Batch deleted successfully"
    });
  } catch (error) {
    console.error("Delete Batch Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete batch"
    });
  }
};

module.exports = {
  getAllBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch,
  getExpirySummary
};