
const Purchase = require("../models/Purchase");
const Product = require("../models/Product");
const Supplier = require("../models/Supplier");

const generatePurchaseOrderNumber = () => {
  return `PO-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
};

// Get all purchases
const getAllPurchases = async (req, res) => {
  try {
    const { status, supplier, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (status) filter.purchaseStatus = status;
    if (supplier) filter.supplier = supplier;

    if (search) {
      filter.purchaseOrderNumber = {
        $regex: search,
        $options: "i"
      };
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

    const [purchases, total] = await Promise.all([
      Purchase.find(filter)
        .populate("supplier", "name companyName")
        .populate("createdBy", "name")
        .populate("items.product", "name sku")
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),

      Purchase.countDocuments(filter)
    ]);

    return res.json({
      success: true,
      total,
      page: pageNumber,
      pages: Math.ceil(total / pageSize),
      purchases
    });
  } catch (error) {
    console.error("Get Purchases Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch purchases"
    });
  }
};

// Get purchase by ID
const getPurchaseById = async (req, res) => {
  try {
    const purchase = await Purchase.findById(req.params.id)
      .populate("supplier")
      .populate("items.product", "name sku");

    if (!purchase) {
      return res.status(404).json({
        success: false,
        message: "Purchase not found"
      });
    }

    return res.json({ success: true, purchase });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid purchase ID"
    });
  }
};

// Create purchase order
const createPurchase = async (req, res) => {
  try {
    const {
      supplier,
      items,
      expectedDeliveryDate,
      shippingCharges = 0,
      notes
    } = req.body;

    if (!supplier || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Supplier and at least one purchase item are required"
      });
    }

    const supplierExists = await Supplier.findById(supplier);

    if (!supplierExists || !supplierExists.isActive) {
      return res.status(400).json({
        success: false,
        message: "Invalid or inactive supplier"
      });
    }

    const shipping = Number(shippingCharges);

    if (!Number.isFinite(shipping) || shipping < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipping charges"
      });
    }

    if (expectedDeliveryDate && !Number.isFinite(Date.parse(expectedDeliveryDate))) {
      return res.status(400).json({
        success: false,
        message: "Invalid expected delivery date"
      });
    }

    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;

    const validatedItems = [];

    for (const item of items) {
      const product = await Product.findById(item.product);

      if (!product || !product.isActive) {
        return res.status(400).json({
          success: false,
          message: "Invalid or inactive product in purchase"
        });
      }

      const quantity = Number(item.orderedQuantity);
      const purchasePrice = Number(item.purchasePrice);
      const discount = Number(item.discount || 0);
      const taxRate = Number(item.taxRate || 0);

      if (
        !Number.isInteger(quantity) || quantity <= 0 ||
        !Number.isFinite(purchasePrice) || purchasePrice < 0 ||
        !Number.isFinite(discount) || discount < 0 ||
        !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100 ||
        discount > quantity * purchasePrice
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid quantity, purchase price, discount, or tax rate"
        });
      }

      const grossAmount = quantity * purchasePrice;
      const taxableAmount = grossAmount - discount;
      const taxAmount = taxableAmount * taxRate / 100;
      const lineSubtotal = taxableAmount + taxAmount;

      subtotal += grossAmount;
      totalDiscount += discount;
      totalTax += taxAmount;

      validatedItems.push({
        product: product._id,
        batchNumber: item.batchNumber || "",
        orderedQuantity: quantity,
        receivedQuantity: 0,
        purchasePrice,
        discount,
        taxRate,
        subtotal: lineSubtotal
      });
    }

    const grandTotal = subtotal - totalDiscount + totalTax + shipping;

    const purchase = await Purchase.create({
      purchaseOrderNumber: generatePurchaseOrderNumber(),
      supplier,
      items: validatedItems,
      expectedDeliveryDate: expectedDeliveryDate || null,
      subtotal,
      totalDiscount,
      totalTax,
      shippingCharges: shipping,
      grandTotal,
      purchaseStatus: "Ordered",
      notes: notes || "",
      createdBy: req.user.id
    });

    return res.status(201).json({
      success: true,
      message: "Purchase order created successfully. Stock will update only after receiving goods.",
      purchase
    });
  } catch (error) {
    console.error("Create Purchase Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create purchase",
      error: error.message
    });
  }
};

// Update purchase order
const updatePurchase = async (req, res) => {
  try {
    const purchase = await Purchase.findById(req.params.id);

    if (!purchase) {
      return res.status(404).json({
        success: false,
        message: "Purchase not found"
      });
    }

    const hasReceivedItems = purchase.items.some(
      item => item.receivedQuantity > 0
    );

    if (
      hasReceivedItems ||
      !["Draft", "Ordered"].includes(purchase.purchaseStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: "Only purchases with no received items and an editable status can be updated"
      });
    }

    if (req.body.expectedDeliveryDate !== undefined) {
      if (
        req.body.expectedDeliveryDate &&
        !Number.isFinite(Date.parse(req.body.expectedDeliveryDate))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid expected delivery date"
        });
      }

      purchase.expectedDeliveryDate =
        req.body.expectedDeliveryDate || null;
    }

    if (req.body.notes !== undefined) {
      purchase.notes = req.body.notes;
    }

    await purchase.save();

    return res.json({
      success: true,
      message: "Purchase updated successfully",
      purchase
    });
  } catch (error) {
    console.error("Update Purchase Error:", error);

    return res.status(400).json({
      success: false,
      message: "Unable to update purchase",
      error: error.message
    });
  }
};

module.exports = {
  getAllPurchases,
  getPurchaseById,
  createPurchase,
  updatePurchase
};
