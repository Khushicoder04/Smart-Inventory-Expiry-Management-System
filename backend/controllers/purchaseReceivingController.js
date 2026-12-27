
const mongoose = require("mongoose");
const Purchase = require("../models/Purchase");
const Batch = require("../models/Batch");
const StockMovement = require("../models/StockMovement");

const receivePurchase = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one receiving item is required"
      });
    }

    await session.withTransaction(async () => {
      const purchase = await Purchase.findById(req.params.id).session(session);

      if (!purchase) {
        throw new Error("Purchase order not found");
      }

      if (["Draft", "Cancelled", "Received"].includes(purchase.purchaseStatus)) {
        throw new Error(`Cannot receive a purchase with status: ${purchase.purchaseStatus}`);
      }

      const seen = new Set();

      for (const receivedItem of items) {
        const {
          itemId,
          receivedQuantity,
          batchNumber,
          expiryDate,
          manufacturingDate,
          location,
          notes
        } = receivedItem;

        if (!mongoose.Types.ObjectId.isValid(itemId)) {
          throw new Error("Invalid purchase item ID");
        }

        if (seen.has(String(itemId))) {
          throw new Error("Duplicate purchase item in receiving request");
        }
        seen.add(String(itemId));

        const item = purchase.items.id(itemId);

        if (!item) {
          throw new Error("Purchase item not found");
        }

        const quantity = Number(receivedQuantity);

        if (!Number.isInteger(quantity) || quantity <= 0) {
          throw new Error("Received quantity must be a positive whole number");
        }

        if (item.receivedQuantity + quantity > item.orderedQuantity) {
          throw new Error(`Receiving quantity exceeds ordered quantity for item ${itemId}`);
        }

        const finalBatchNumber = (batchNumber || item.batchNumber || "").trim().toUpperCase();

        if (!finalBatchNumber || !expiryDate || !Number.isFinite(Date.parse(expiryDate))) {
          throw new Error("Valid batch number and expiry date are required");
        }

        const expiry = new Date(expiryDate);
        if (expiry <= new Date()) {
          throw new Error("Expiry date must be in the future");
        }

        let manufacturing = null;
        if (manufacturingDate) {
          manufacturing = new Date(manufacturingDate);
          if (!Number.isFinite(manufacturing.getTime()) || manufacturing > expiry) {
            throw new Error("Invalid manufacturing date");
          }
        }

        const product = await mongoose.model("Product")
          .findById(item.product)
          .session(session);

        if (!product || !product.isActive) {
          throw new Error("A product in this purchase is unavailable");
        }

        let batch = await Batch.findOne({
          product: item.product,
          batchNumber: finalBatchNumber
        }).session(session);

        let previousQuantity = 0;

        if (batch) {
          if (
            batch.expiryDate.getTime() !== expiry.getTime() ||
            batch.purchasePrice !== item.purchasePrice
          ) {
            throw new Error(
              `Batch ${finalBatchNumber} already exists with different expiry date or purchase price`
            );
          }

          previousQuantity = batch.availableQuantity;
          batch.receivedQuantity += quantity;
          batch.availableQuantity += quantity;
          batch.status = "Active";
          await batch.save({ session });
        } else {
          batch = new Batch({
            product: item.product,
            batchNumber: finalBatchNumber,
            manufacturingDate: manufacturing,
            expiryDate: expiry,
            receivedQuantity: quantity,
            availableQuantity: quantity,
            purchasePrice: item.purchasePrice,
            supplier: purchase.supplier,
            purchase: purchase._id,
            location: location || "Main Warehouse",
            notes: notes || "",
            createdBy: req.user.id
          });

          await batch.save({ session });
        }

        item.receivedQuantity += quantity;
        item.batch = batch._id;

        const movement = new StockMovement({
          movementId: `PUR-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
          product: item.product,
          batch: batch._id,
          movementType: "Purchase",
          quantity,
          direction: "IN",
          previousQuantity,
          newQuantity: previousQuantity + quantity,
          referenceModel: "Purchase",
          referenceId: purchase._id,
          reason: "Purchase goods received",
          performedBy: req.user.id
        });

        await movement.save({ session });
      }

      const fullyReceived = purchase.items.every(
        item => item.receivedQuantity === item.orderedQuantity
      );

      const partiallyReceived = purchase.items.some(
        item => item.receivedQuantity > 0
      );

      purchase.purchaseStatus = fullyReceived
        ? "Received"
        : partiallyReceived
          ? "Partially Received"
          : "Ordered";

      purchase.actualDeliveryDate = fullyReceived ? new Date() : purchase.actualDeliveryDate;

      await purchase.save({ session });
    });

    const updatedPurchase = await Purchase.findById(req.params.id)
      .populate("supplier", "name companyName")
      .populate("items.product", "name sku");

    return res.status(200).json({
      success: true,
      message: "Purchase receiving processed successfully",
      purchase: updatedPurchase
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  } finally {
    await session.endSession();
  }
};

module.exports = { receivePurchase };
