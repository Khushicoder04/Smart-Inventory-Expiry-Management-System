
const Supplier = require("../models/Supplier");

// Generate unique supplier code
const generateSupplierCode = async () => {
  let supplierCode;

  do {
    supplierCode = `SUP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  } while (await Supplier.exists({ supplierCode }));

  return supplierCode;
};

// Get all suppliers
const getAllSuppliers = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { companyName: { $regex: search, $options: "i" } },
        { contactPerson: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { supplierCode: { $regex: search, $options: "i" } }
      ];
    }

    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 20));

    const [suppliers, total] = await Promise.all([
      Supplier.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),
      Supplier.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: pageNumber,
      pages: Math.ceil(total / pageSize),
      suppliers
    });
  } catch (error) {
    console.error("Get Suppliers Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch suppliers"
    });
  }
};

// Get supplier by ID
const getSupplierById = async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found"
      });
    }

    return res.status(200).json({ success: true, supplier });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid supplier ID"
    });
  }
};

// Create supplier
const createSupplier = async (req, res) => {
  try {
    const {
      name,
      companyName,
      contactPerson,
      email,
      phone,
      address,
      gstNumber,
      paymentTerms,
      outstandingBalance,
      notes
    } = req.body;

    if (!name?.trim() || !phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Supplier name and phone are required"
      });
    }

    // Support both string and object address formats
    const formattedAddress =
      typeof address === "string"
        ? { street: address }
        : address || {};

    const supplierCode = await generateSupplierCode();

    const supplier = await Supplier.create({
      supplierCode,
      name: name.trim(),
      companyName,
      contactPerson,
      email: email?.trim().toLowerCase(),
      phone: phone.trim(),
      address: formattedAddress,
      gstNumber,
      paymentTerms: paymentTerms || "Immediate",
      outstandingBalance: Number(outstandingBalance || 0),
      notes,
      createdBy: req.user.id
    });

    return res.status(201).json({
      success: true,
      message: "Supplier created successfully",
      supplier
    });
  } catch (error) {
    console.error("Create Supplier Error:", error);

    return res.status(error.name === "ValidationError" ? 400 : 500).json({
      success: false,
      message: error.message || "Unable to create supplier"
    });
  }
};

// Update supplier
const updateSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found"
      });
    }

    const allowedFields = [
      "name",
      "companyName",
      "contactPerson",
      "email",
      "phone",
      "address",
      "gstNumber",
      "paymentTerms",
      "outstandingBalance",
      "notes",
      "isActive"
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        supplier[field] =
          field === "address" && typeof req.body[field] === "string"
            ? { street: req.body[field] }
            : req.body[field];
      }
    }

    if (supplier.name) supplier.name = supplier.name.trim();
    if (supplier.email) supplier.email = supplier.email.trim().toLowerCase();

    await supplier.save();

    return res.status(200).json({
      success: true,
      message: "Supplier updated successfully",
      supplier
    });
  } catch (error) {
    console.error("Update Supplier Error:", error);
    return res.status(error.name === "ValidationError" ? 400 : 500).json({
      success: false,
      message: error.message || "Unable to update supplier"
    });
  }
};

// Delete supplier
const deleteSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found"
      });
    }

    await supplier.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Supplier deleted successfully"
    });
  } catch (error) {
    console.error("Delete Supplier Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete supplier"
    });
  }
};

module.exports = {
  getAllSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier
};
