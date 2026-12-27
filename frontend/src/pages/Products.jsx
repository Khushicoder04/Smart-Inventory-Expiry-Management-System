
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Package,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Boxes,
  AlertTriangle,
  Filter,
  Eye,
  Tag,
} from "lucide-react";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAuth } from "../context/AuthContext";

const emptyForm = {
  name: "",
  sku: "",
  barcode: "",
  category: "",
  subcategory: "",
  brand: "",
  unit: "Piece",
  purchasePrice: "",
  sellingPrice: "",
  taxRate: "0",
  minStockLevel: "5",
  maxStockLevel: "",
  reorderLevel: "5",
  isBatchTracked: true,
};

const unitOptions = [
  { value: "Piece", label: "Piece (pcs)" },
  { value: "Box", label: "Box" },
  { value: "Packet", label: "Packet" },
  { value: "Kg", label: "Kilogram (kg)" },
  { value: "Gram", label: "Gram (g)" },
  { value: "Liter", label: "Liter (L)" },
  { value: "Milliliter", label: "Milliliter (ml)" },
  { value: "Bottle", label: "Bottle" },
  { value: "Dozen", label: "Dozen" },
  { value: "Meter", label: "Meter" },
  { value: "Other", label: "Other" },
];

function getList(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data?.[key])) return data.data[key];
  return [];
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}

export default function Products() {
  const { user, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const canManage = ["Admin", "Manager"].includes(user?.role);

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const [productResponse, categoryResponse] = await Promise.all([
        api.get("/products"),
        api.get("/categories"),
      ]);

      setProducts(getList(productResponse.data, "products"));
      setCategories(getList(categoryResponse.data, "categories"));
    } catch (err) {
      console.error("Products loading error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load products. Check your backend and API routes."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredProducts = useMemo(() => {
    const term = search.toLowerCase().trim();

    return products.filter((product) => {
      const matchesSearch =
        product.name?.toLowerCase().includes(term) ||
        product.sku?.toLowerCase().includes(term) ||
        product.barcode?.toLowerCase().includes(term) ||
        product.brand?.toLowerCase().includes(term);

      const categoryId =
        typeof product.category === "object"
          ? product.category?._id
          : product.category;

      const matchesCategory =
        categoryFilter === "all" || categoryId === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, categoryFilter]);

  const getStock = (product) => {
    return Number(
      product.totalStock ??
        product.availableQuantity ??
        product.stockQuantity ??
        product.stock ??
        0
    );
  };

  const getCategoryName = (product) => {
    if (typeof product.category === "object") {
      return product.category?.name || "Uncategorized";
    }

    return (
      categories.find((category) => category._id === product.category)
        ?.name || "Uncategorized"
    );
  };

  const getStockStatus = (product) => {
    const stock = getStock(product);
    const reorder = Number(
      product.reorderLevel ?? product.minStockLevel ?? 5
    );

    if (stock <= 0) {
      return {
        label: "Out of stock",
        style: "bg-red-50 text-red-600",
      };
    }

    if (stock <= reorder) {
      return {
        label: "Low stock",
        style: "bg-amber-50 text-amber-700",
      };
    }

    return {
      label: "In stock",
      style: "bg-emerald-50 text-emerald-700",
    };
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product._id);

    setForm({
      name: product.name || "",
      sku: product.sku || "",
      barcode: product.barcode || "",
      category:
        typeof product.category === "object"
          ? product.category?._id || ""
          : product.category || "",
      subcategory: product.subcategory || "",
      brand: product.brand || "",
      unit: product.unit || "Piece",
      purchasePrice: product.purchasePrice ?? "",
      sellingPrice: product.sellingPrice ?? "",
      taxRate: product.taxRate ?? "0",
      minStockLevel: product.minStockLevel ?? "5",
      maxStockLevel: product.maxStockLevel ?? "",
      reorderLevel: product.reorderLevel ?? "5",
      isBatchTracked: product.isBatchTracked ?? true,
    });

    setError("");
    setModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim() || !form.sku.trim() || !form.category) {
      setError("Product name, SKU and category are required.");
      return;
    }

    if (
      form.purchasePrice === "" ||
      form.sellingPrice === "" ||
      Number(form.purchasePrice) < 0 ||
      Number(form.sellingPrice) < 0
    ) {
      setError("Please enter valid purchase and selling prices.");
      return;
    }

    setSaving(true);
    setError("");

    const payload = {
      ...form,
      name: form.name.trim(),
      sku: form.sku.trim(),
      barcode: form.barcode.trim(),
      brand: form.brand.trim(),
      purchasePrice: Number(form.purchasePrice),
      sellingPrice: Number(form.sellingPrice),
      taxRate: Number(form.taxRate || 0),
      minStockLevel: Number(form.minStockLevel || 0),
      maxStockLevel:
        form.maxStockLevel === ""
          ? undefined
          : Number(form.maxStockLevel),
      reorderLevel: Number(form.reorderLevel || 0),
    };

    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
      } else {
        await api.post("/products", payload);
      }

      setModalOpen(false);
      setForm({ ...emptyForm });
      setEditingId(null);

      await fetchData();
    } catch (err) {
      console.error("Save product error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to save product. Please check the entered information."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!canManage) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    setError("");

    try {
      await api.delete(`/products/${product._id}`);
      await fetchData();
    } catch (err) {
      console.error("Delete product error:", err);
      setError(
        err.response?.data?.message || "Unable to delete this product."
      );
    }
  };

  const activeProducts = products.filter(
    (product) => product.isActive !== false
  ).length;

  const lowStock = products.filter((product) => {
    const stock = getStock(product);
    const reorder = Number(
      product.reorderLevel ?? product.minStockLevel ?? 5
    );

    return stock > 0 && stock <= reorder;
  }).length;

  const outOfStock = products.filter(
    (product) => getStock(product) <= 0
  ).length;

  return (
    <div className="flex min-h-screen bg-[#f6f8fc]">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        onLogout={logout}
        user={user}
      />

      <div className="min-w-0 flex-1">
        <Topbar user={user} />

        <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
          {/* Page heading */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-blue-600">
                INVENTORY MANAGEMENT
              </p>

              <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
                Products
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Manage your product catalogue, pricing and stock levels.
              </p>
            </div>

            {canManage && (
              <button
                onClick={openAddModal}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                <Plus size={18} />
                Add Product
              </button>
            )}
          </section>

          {/* Error message */}
          {error && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <span>{error}</span>
              <button onClick={() => setError("")}>
                <X size={18} />
              </button>
            </div>
          )}

          {!canManage && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              You have {user?.role || "Staff"} access. You can view products,
              but only Admin and Manager accounts can manage them.
            </div>
          )}

          {/* Summary cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              {
                title: "Total Products",
                value: products.length,
                icon: Package,
                color: "text-blue-600 bg-blue-50",
              },
              {
                title: "Active Products",
                value: activeProducts,
                icon: Boxes,
                color: "text-emerald-600 bg-emerald-50",
              },
              {
                title: "Low / Out of Stock",
                value: lowStock + outOfStock,
                icon: AlertTriangle,
                color: "text-amber-600 bg-amber-50",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">{item.title}</p>

                  <div className={`rounded-xl p-2.5 ${item.color}`}>
                    <item.icon size={20} />
                  </div>
                </div>

                <h2 className="mt-3 text-3xl font-bold text-slate-900">
                  {loading ? "—" : item.value}
                </h2>
              </div>
            ))}
          </section>

          {/* Product catalogue */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:px-6">
              <div>
                <h2 className="font-bold text-slate-900">
                  Product Catalogue
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {filteredProducts.length} products displayed
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, SKU, barcode..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-400 sm:w-64"
                  />
                </div>

                <div className="relative">
                  <Filter
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-8 text-sm outline-none sm:w-48"
                  >
                    <option value="all">All categories</option>

                    {categories.map((category) => (
                      <option key={category._id} value={category._id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={fetchData}
                  className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"
                  title="Refresh products"
                >
                  <RefreshCw size={17} />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-6 py-4">Product</th>
                    <th className="px-6 py-4">SKU / Barcode</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Purchase Price</th>
                    <th className="px-6 py-4">Selling Price</th>
                    <th className="px-6 py-4">Stock</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading && (
                    <tr>
                      <td
                        colSpan="8"
                        className="px-6 py-16 text-center text-slate-400"
                      >
                        Loading products...
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    filteredProducts.map((product) => {
                      const status = getStockStatus(product);

                      return (
                        <tr
                          key={product._id}
                          className="transition hover:bg-slate-50"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                <Package size={19} />
                              </div>

                              <div>
                                <p className="font-semibold text-slate-800">
                                  {product.name}
                                </p>
                                <p className="text-xs text-slate-400">
                                  {product.brand || "No brand"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <p className="font-medium text-slate-700">
                              {product.sku}
                            </p>
                            <p className="text-xs text-slate-400">
                              {product.barcode || "No barcode"}
                            </p>
                          </td>

                          <td className="px-6 py-4 text-slate-600">
                            {getCategoryName(product)}
                          </td>

                          <td className="px-6 py-4 text-slate-600">
                            ₹
                            {Number(product.purchasePrice || 0).toLocaleString(
                              "en-IN"
                            )}
                          </td>

                          <td className="px-6 py-4 font-semibold text-slate-800">
                            ₹
                            {Number(product.sellingPrice || 0).toLocaleString(
                              "en-IN"
                            )}
                          </td>

                          <td className="px-6 py-4 font-semibold text-slate-700">
                            {getStock(product)} {product.unit || "Piece"}
                          </td>

                          <td className="px-6 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${status.style}`}
                            >
                              {status.label}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex justify-end gap-1">
                              <button
                                onClick={() => setSelectedProduct(product)}
                                title="View"
                                className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                              >
                                <Eye size={17} />
                              </button>

                              {canManage && (
                                <>
                                  <button
                                    onClick={() => openEditModal(product)}
                                    title="Edit"
                                    className="rounded-lg p-2 text-slate-400 hover:bg-amber-50 hover:text-amber-600"
                                  >
                                    <Pencil size={17} />
                                  </button>

                                  <button
                                    onClick={() => handleDelete(product)}
                                    title="Delete"
                                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 size={17} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                  {!loading && filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan="8" className="px-6 py-16 text-center">
                        <Package
                          size={34}
                          className="mx-auto text-slate-300"
                        />
                        <p className="mt-3 font-semibold text-slate-600">
                          No products found
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Add your first product to get started.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:px-7">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Enter product information below.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="max-h-[75vh] space-y-5 overflow-y-auto p-5 sm:p-7"
            >
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
                  <Package size={17} className="text-blue-600" />
                  Basic Information
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Product Name *">
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      required
                      className="input-field"
                      placeholder="Enter product name"
                    />
                  </Field>

                  <Field label="SKU *">
                    <input
                      name="sku"
                      value={form.sku}
                      onChange={handleChange}
                      required
                      className="input-field"
                      placeholder="e.g. PROD-001"
                    />
                  </Field>

                  <Field label="Barcode">
                    <input
                      name="barcode"
                      value={form.barcode}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="Barcode number"
                    />
                  </Field>

                  <Field label="Brand">
                    <input
                      name="brand"
                      value={form.brand}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="Brand name"
                    />
                  </Field>

                  <Field label="Category *">
                    <select
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                      required
                      className="input-field"
                    >
                      <option value="">Select category</option>
                      {categories.map((category) => (
                        <option key={category._id} value={category._id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Subcategory">
                    <input
                      name="subcategory"
                      value={form.subcategory}
                      onChange={handleChange}
                      className="input-field"
                      placeholder="Subcategory"
                    />
                  </Field>

                  <Field label="Unit">
                    <select
                      name="unit"
                      value={form.unit}
                      onChange={handleChange}
                      className="input-field"
                    >
                      {unitOptions.map((unit) => (
                        <option key={unit.value} value={unit.value}>
                          {unit.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
                  <Tag size={17} className="text-blue-600" />
                  Pricing & Tax
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Field label="Purchase Price (₹) *">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      name="purchasePrice"
                      value={form.purchasePrice}
                      onChange={handleChange}
                      required
                      className="input-field"
                    />
                  </Field>

                  <Field label="Selling Price (₹) *">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      name="sellingPrice"
                      value={form.sellingPrice}
                      onChange={handleChange}
                      required
                      className="input-field"
                    />
                  </Field>

                  <Field label="Tax Rate (%)">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      name="taxRate"
                      value={form.taxRate}
                      onChange={handleChange}
                      className="input-field"
                    />
                  </Field>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
                  <Boxes size={17} className="text-blue-600" />
                  Stock Configuration
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <Field label="Minimum Stock">
                    <input
                      type="number"
                      min="0"
                      name="minStockLevel"
                      value={form.minStockLevel}
                      onChange={handleChange}
                      className="input-field"
                    />
                  </Field>

                  <Field label="Maximum Stock">
                    <input
                      type="number"
                      min="0"
                      name="maxStockLevel"
                      value={form.maxStockLevel}
                      onChange={handleChange}
                      className="input-field"
                    />
                  </Field>

                  <Field label="Reorder Level">
                    <input
                      type="number"
                      min="0"
                      name="reorderLevel"
                      value={form.reorderLevel}
                      onChange={handleChange}
                      className="input-field"
                    />
                  </Field>
                </div>

                <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-xl bg-blue-50 p-4">
                  <input
                    type="checkbox"
                    name="isBatchTracked"
                    checked={form.isBatchTracked}
                    onChange={handleChange}
                    className="h-4 w-4 accent-blue-600"
                  />

                  <span>
                    <span className="block text-sm font-semibold text-slate-800">
                      Enable batch tracking
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">
                      Track manufacturing dates and expiry dates for this
                      product.
                    </span>
                  </span>
                </label>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Product"
                      : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Details Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Product Details
              </h2>

              <button
                onClick={() => setSelectedProduct(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {[
                ["Name", selectedProduct.name],
                ["SKU", selectedProduct.sku],
                ["Barcode", selectedProduct.barcode || "—"],
                ["Category", getCategoryName(selectedProduct)],
                ["Brand", selectedProduct.brand || "—"],
                ["Unit", selectedProduct.unit || "Piece"],
                ["Purchase Price", `₹${selectedProduct.purchasePrice ?? 0}`],
                ["Selling Price", `₹${selectedProduct.sellingPrice ?? 0}`],
                [
                  "Stock",
                  `${getStock(selectedProduct)} ${
                    selectedProduct.unit || "Piece"
                  }`,
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between gap-4 border-b border-slate-100 pb-3 text-sm"
                >
                  <span className="text-slate-500">{label}</span>
                  <span className="text-right font-semibold text-slate-800">
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
