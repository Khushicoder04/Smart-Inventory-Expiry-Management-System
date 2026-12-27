
const mongoose = require("mongoose");
const Sale = require("../models/Sale");
const Product = require("../models/Product");
const Batch = require("../models/Batch");
const StockMovement = require("../models/StockMovement");

const generateInvoiceNumber = () =>
  `INV-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

// Get all sales
const getAllSales = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (status) filter.saleStatus = status;

    if (search) {
      filter.$or = [
        { invoiceNumber: { $regex: search, $options: "i" } },
        { "customer.name": { $regex: search, $options: "i" } },
        { "customer.phone": { $regex: search, $options: "i" } }
      ];
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

    const [sales, total] = await Promise.all([
      Sale.find(filter)
        .populate("items.product", "name sku")
        .populate("items.batch", "batchNumber expiryDate")
        .populate("createdBy", "name")
        .sort({ saleDate: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),

      Sale.countDocuments(filter)
    ]);

    return res.json({
      success: true,
      total,
      page: pageNumber,
      pages: Math.ceil(total / pageSize),
      sales
    });
  } catch (error) {
    console.error("Get Sales Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch sales"
    });
  }
};

// Get sale by ID
const getSaleById = async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate("items.product", "name sku")
      .populate("items.batch", "batchNumber expiryDate")
      .populate("createdBy", "name");

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found"
      });
    }

    return res.json({ success: true, sale });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid sale ID"
    });
  }
};

// Create sale with FEFO stock deduction
const createSale = async (req, res) => {
  const session = await mongoose.startSession();

  try {
   const {
  customer,
  items,
  paymentMethod = "Cash",
  amountPaid,
  amountReceived,
  notes
} = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one sale item is required"
      });
    }

    const allowedPaymentMethods = [
      "Cash", "Card", "UPI", "Bank Transfer", "Credit"
    ];

    if (!allowedPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method"
      });
    }

    let createdSale;

    await session.withTransaction(async () => {
      const saleItems = [];
      let subtotal = 0;
      let totalDiscount = 0;
      let totalTax = 0;

      // Combine duplicate product lines to avoid processing the same stock twice
      const requestedProducts = new Map();

      for (const item of items) {
        if (!mongoose.Types.ObjectId.isValid(item.product)) {
          throw new Error("Invalid product ID");
        }

        const quantity = Number(item.quantity);
        const discount = Number(item.discount || 0);

        if (
          !Number.isInteger(quantity) || quantity <= 0 ||
          !Number.isFinite(discount) || discount < 0
        ) {
          throw new Error("Invalid sale quantity or discount");
        }

        const key = String(item.product);
        const existing = requestedProducts.get(key);

        if (existing) {
          existing.quantity += quantity;
          existing.discount += discount;
        } else {
          requestedProducts.set(key, {
            product: item.product,
            quantity,
            discount
          });
        }
      }

      for (const requested of requestedProducts.values()) {
        const product = await Product.findById(requested.product).session(session);

        if (!product || !product.isActive) {
          throw new Error("Product not found or inactive");
        }

        const sellingPrice = Number(product.sellingPrice);
        const taxRate = Number(product.taxRate || 0);

        if (
          !Number.isFinite(sellingPrice) || sellingPrice < 0 ||
          !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100
        ) {
          throw new Error(`Invalid price or tax configuration for ${product.name}`);
        }

        const grossAmount = requested.quantity * sellingPrice;
        const discount = requested.discount;

        if (discount > grossAmount) {
          throw new Error(`Discount exceeds item value for ${product.name}`);
        }

        const taxableAmount = grossAmount - discount;
        const taxAmount = taxableAmount * taxRate / 100;

        subtotal += grossAmount;
        totalDiscount += discount;
        totalTax += taxAmount;

        let remaining = requested.quantity;

        // FEFO: earliest expiry first, excluding expired and quarantined batches
        const batches = await Batch.find({
          product: product._id,
          status: "Active",
          expiryDate: { $gt: new Date() },
          $expr: {
            $gt: [
              { $subtract: ["$availableQuantity", "$reservedQuantity"] },
              0
            ]
          }
        })
          .sort({ expiryDate: 1, createdAt: 1 })
          .session(session);

        for (const batch of batches) {
          if (remaining <= 0) break;

          const sellable = Math.max(
            0,
            batch.availableQuantity - batch.reservedQuantity
          );

          const deducted = Math.min(remaining, sellable);

          if (deducted <= 0) continue;

          const previousQuantity = batch.availableQuantity;

          // Conditional update protects against selling unavailable stock
          const updateResult = await Batch.updateOne(
            {
              _id: batch._id,
              availableQuantity: { $gte: deducted },
              $expr: {
                $gte: [
                  { $subtract: ["$availableQuantity", "$reservedQuantity"] },
                  deducted
                ]
              }
            },
            {
              $inc: { availableQuantity: -deducted }
            },
            { session }
          );

          if (updateResult.modifiedCount !== 1) {
            throw new Error("Stock changed during sale. Please try again.");
          }

          const newQuantity = previousQuantity - deducted;

          if (newQuantity === 0) {
            await Batch.updateOne(
              { _id: batch._id },
              { $set: { status: "Depleted" } },
              { session }
            );
          }

          const allocatedDiscount =
            discount * (deducted / requested.quantity);

          const allocatedTaxable =
            deducted * sellingPrice - allocatedDiscount;

          const allocatedTax = allocatedTaxable * taxRate / 100;

          saleItems.push({
            product: product._id,
            batch: batch._id,
            quantity: deducted,
            sellingPrice,
            discount: allocatedDiscount,
            taxRate,
            subtotal: allocatedTaxable + allocatedTax
          });

          await StockMovement.create([{
            movementId: `SAL-${Date.now()}-${Math.floor(Math.random() * 1000000)}`,
            product: product._id,
            batch: batch._id,
            movementType: "Sale",
            quantity: deducted,
            direction: "OUT",
            previousQuantity,
            newQuantity,
            referenceModel: "Sale",
            reason: "Customer sale - FEFO allocation",
            performedBy: req.user.id
          }], { session });

          remaining -= deducted;
        }

        if (remaining > 0) {
          throw new Error(
            `Insufficient available stock for ${product.name}. Missing ${remaining} units.`
          );
        }
      }

      
const roundMoney = (value) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const finalSubtotal = roundMoney(subtotal);
const finalDiscount = roundMoney(totalDiscount);
const finalTax = roundMoney(totalTax);

const grandTotal = roundMoney(
  finalSubtotal - finalDiscount + finalTax
);

// Actual money received from the customer
const receivedInput = amountReceived ?? amountPaid;

const received = receivedInput === undefined
  ? (paymentMethod === "Credit" ? 0 : grandTotal)
  : Number(receivedInput);

if (!Number.isFinite(received) || received < 0) {
  throw new Error("Invalid payment amount");
}

// Only cash payments can receive more than the bill total
if (paymentMethod !== "Cash" && received > grandTotal) {
  throw new Error("Amount received cannot exceed the sale total");
}

// Amount actually applied to the bill
const paid = roundMoney(Math.min(received, grandTotal));

// Return extra cash to the customer
const changeReturned = paymentMethod === "Cash"
  ? roundMoney(Math.max(0, received - grandTotal))
  : 0;

const paymentStatus =
  paid === 0 ? "Pending" :
  paid < grandTotal ? "Partially Paid" : "Paid";

const [sale] = await Sale.create([{
  invoiceNumber: generateInvoiceNumber(),
  customer: {
    name: customer?.name || "Walk-in Customer",
    phone: customer?.phone || "",
    email: customer?.email || ""
  },
  items: saleItems,
  subtotal: finalSubtotal,
  totalDiscount: finalDiscount,
  totalTax: finalTax,
  grandTotal,
  paymentMethod,
  paymentStatus,
  amountPaid: paid,
  amountReceived: roundMoney(received),
  changeReturned,
  saleStatus: "Completed",
  notes: notes || "",
  createdBy: req.user.id
}], { session });

// Link stock movements to the created sale
await StockMovement.updateMany(
  {
    referenceModel: "Sale",
    referenceId: null,
    performedBy: req.user.id,
    reason: "Customer sale - FEFO allocation"
  },
  { $set: { referenceId: sale._id } },
  { session }
);

createdSale = sale;

    });

    return res.status(201).json({
      success: true,
      message: "Sale completed and stock deducted using FEFO",
      sale: createdSale
    });

  } catch (error) {
    console.error("Create Sale Error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to complete sale"
    });
  } finally {
    await session.endSession();
  }
};

module.exports = {
  getAllSales,
  getSaleById,
  createSale
};
