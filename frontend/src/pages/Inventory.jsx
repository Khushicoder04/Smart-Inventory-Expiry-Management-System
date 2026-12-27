
import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Package,
  Boxes,
  AlertTriangle,
  CalendarDays,
  Trash2,
  X,
  Warehouse,
  Filter,
} from "lucide-react";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAuth } from "../context/AuthContext";

const initialForm = {
  product: "",
  batchNumber: "",
  manufacturingDate: "",
  expiryDate: "",
  receivedQuantity: "",
  purchasePrice: "",
  supplier: "",
  location: "",
  notes: "",
};

function getItems(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getExpiryStatus(date) {
  if (!date) {
    return {
      label: "No expiry date",
      color: "bg-slate-100 text-slate-600",
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(date);
  expiry.setHours(0, 0, 0, 0);

  const days = Math.ceil(
    (expiry - today) / (1000 * 60 * 60 * 24)
  );

  if (days < 0) {
    return { label: "Expired", color: "bg-red-100 text-red-700" };
  }

  if (days <= 30) {
    return {
      label: "Expiring Soon",
      color: "bg-amber-100 text-amber-700",
    };
  }

  return { label: "Safe", color: "bg-green-100 text-green-700" };
}

export default function Inventory() {
  const { user, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [batches, setBatches] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const [search, setSearch] = useState("");
  const [expiryFilter, setExpiryFilter] = useState("");

  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const canManage = ["Admin", "Manager"].includes(user?.role);

  const fetchData = useCallback(async () => {
    setLoading(true);

    try {
      const [batchResponse, productResponse, supplierResponse] =
        await Promise.all([
          api.get("/batches", {
            params: {
              limit: 100,
              search: search || undefined,
              expiry: expiryFilter || undefined,
            },
          }),

          api.get("/products", {
            params: { limit: 100 },
          }),

          api.get("/suppliers", {
            params: { limit: 100 },
          }).catch(() => ({ data: { suppliers: [] } })),
        ]);

      setBatches(getItems(batchResponse.data, "batches"));
      setProducts(getItems(productResponse.data, "products"));
      setSuppliers(getItems(supplierResponse.data, "suppliers"));
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load inventory data."
      );
    } finally {
      setLoading(false);
    }
  }, [search, expiryFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const updateField = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // CREATE NEW STOCK BATCH
  const handleCreate = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    // Validate required fields
    if (
      !form.product ||
      !form.batchNumber.trim() ||
      !form.receivedQuantity ||
      !form.expiryDate
    ) {
      setError(
        "Product, batch number, quantity and expiry date are required."
      );
      return;
    }

    if (Number(form.receivedQuantity) <= 0) {
      setError("Quantity must be greater than zero.");
      return;
    }

    if (
      form.manufacturingDate &&
      new Date(form.expiryDate) <= new Date(form.manufacturingDate)
    ) {
      setError("Expiry date must be after manufacturing date.");
      return;
    }

    if (new Date(form.expiryDate) < new Date(new Date().toDateString())) {
      setError("Please enter a valid future expiry date.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        product: form.product,
        batchNumber: form.batchNumber.trim(),
        receivedQuantity: Number(form.receivedQuantity),
        expiryDate: form.expiryDate,
        purchasePrice: Number(form.purchasePrice || 0),
      };

      if (form.manufacturingDate) {
        payload.manufacturingDate = form.manufacturingDate;
      }

      if (form.supplier) {
        payload.supplier = form.supplier;
      }

      if (form.location) {
        payload.location = form.location;
      }

      if (form.notes) {
        payload.notes = form.notes;
      }

      await api.post("/batches", payload);

      setShowModal(false);
      setForm(initialForm);
      setError("");
      setSuccess("Stock batch added successfully!");

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to add batch. Please check the entered details."
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE BATCH
  const handleDelete = async (batch) => {
    if (!window.confirm(`Delete batch ${batch.batchNumber}?`)) {
      return;
    }

    try {
      await api.delete(`/batches/${batch._id}`);

      setSuccess("Batch deleted successfully.");
      setError("");

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete batch."
      );
    }
  };

  const totalStock = batches.reduce(
    (sum, batch) =>
      sum + Number(batch.availableQuantity || 0),
    0
  );

  const expiredCount = batches.filter(
    (batch) =>
      getExpiryStatus(batch.expiryDate).label === "Expired"
  ).length;

  const expiringCount = batches.filter(
    (batch) =>
      getExpiryStatus(batch.expiryDate).label === "Expiring Soon"
  ).length;

  return (
  <div className="flex min-h-screen bg-slate-50">
    <Sidebar
      collapsed={collapsed}
      setCollapsed={setCollapsed}
      onLogout={logout}
      user={user}
    />

    <div className="min-w-0 flex-1">
        <Topbar
          user={user}
          onMenuClick={() => setCollapsed(!collapsed)}
        />

        <main className="p-5 md:p-8">
          {/* PAGE HEADER */}
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Warehouse size={16} />
                Inventory Management
              </div>

              <h1 className="mt-2 text-2xl font-bold text-slate-900">
                Inventory & Batches
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Manage stock quantities, batches and product expiry dates.
              </p>
            </div>

            {canManage && (
              <button
                onClick={() => {
                  setError("");
                  setForm(initialForm);
                  setShowModal(true);
                }}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700"
              >
                <Plus size={18} />
                Add Batch
              </button>
            )}
          </div>

          {/* MESSAGES */}
          {error && !showModal && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {success}
            </div>
          )}

          {/* SUMMARY CARDS */}
          <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              title="Total Batches"
              value={batches.length}
              icon={Boxes}
              color="blue"
            />

            <SummaryCard
              title="Total Available Stock"
              value={totalStock.toLocaleString()}
              icon={Package}
              color="indigo"
            />

            <SummaryCard
              title="Expiring Soon"
              value={expiringCount}
              icon={CalendarDays}
              color="amber"
            />

            <SummaryCard
              title="Expired Batches"
              value={expiredCount}
              icon={AlertTriangle}
              color="red"
            />
          </div>

          {/* SEARCH AND FILTER */}
          <div className="mb-5 flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={18}
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search batch number..."
                className="input-field pl-10"
              />
            </div>

            <div className="relative">
              <Filter
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={16}
              />

              <select
                value={expiryFilter}
                onChange={(e) => setExpiryFilter(e.target.value)}
                className="input-field min-w-[165px] pl-9"
              >
                <option value="">All expiry dates</option>
                <option value="safe">Safe</option>
                <option value="expiring">Expiring Soon</option>
                <option value="expired">Expired</option>
              </select>
            </div>

            <button
              onClick={fetchData}
              className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {/* BATCH TABLE */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="font-bold text-slate-900">
                  Stock Batches
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {batches.length} batches found
                </p>
              </div>
            </div>

            {loading ? (
              <div className="p-12 text-center text-sm text-slate-500">
                Loading inventory...
              </div>
            ) : batches.length === 0 ? (
              <div className="p-12 text-center">
                <Warehouse
                  size={36}
                  className="mx-auto text-slate-300"
                />

                <h3 className="mt-3 font-semibold text-slate-700">
                  No batches found
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Add your first stock batch to increase available inventory.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Product</th>
                      <th className="px-5 py-4">Batch Number</th>
                      <th className="px-5 py-4">Available</th>
                      <th className="px-5 py-4">Purchase Price</th>
                      <th className="px-5 py-4">Expiry Date</th>
                      <th className="px-5 py-4">Status</th>
                      {canManage && (
                        <th className="px-5 py-4">Action</th>
                      )}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {batches.map((batch) => {
                      const expiry = getExpiryStatus(batch.expiryDate);

                      return (
                        <tr
                          key={batch._id}
                          className="hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-800">
                              {batch.product?.name || "Unknown Product"}
                            </p>

                            <p className="text-xs text-slate-400">
                              {batch.product?.sku || ""}
                            </p>
                          </td>

                          <td className="px-5 py-4 font-medium text-slate-700">
                            {batch.batchNumber}
                          </td>

                          <td className="px-5 py-4 font-semibold text-slate-800">
                            {batch.availableQuantity ?? 0}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            ₹{Number(batch.purchasePrice || 0).toFixed(2)}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {batch.expiryDate
                              ? new Date(batch.expiryDate).toLocaleDateString()
                              : "—"}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${expiry.color}`}
                            >
                              {expiry.label}
                            </span>
                          </td>

                          {canManage && (
                            <td className="px-5 py-4">
                              {user?.role === "Admin" && (
                                <button
                                  onClick={() => handleDelete(batch)}
                                  title="Delete batch"
                                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 size={17} />
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* ADD BATCH MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-6 w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Add New Batch
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Enter the stock received for a product.
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 p-5">
              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Product *
                </label>

                <select
                  name="product"
                  value={form.product}
                  onChange={updateField}
                  required
                  className="input-field"
                >
                  <option value="">Select product</option>

                  {products.map((product) => (
                    <option key={product._id} value={product._id}>
                      {product.name} ({product.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Batch Number *"
                  name="batchNumber"
                  value={form.batchNumber}
                  onChange={updateField}
                  required
                  placeholder="e.g. MAG-001"
                />

                <FormField
                  label="Received Quantity *"
                  name="receivedQuantity"
                  type="number"
                  min="1"
                  value={form.receivedQuantity}
                  onChange={updateField}
                  required
                  placeholder="e.g. 50"
                />

                <FormField
                  label="Manufacturing Date"
                  name="manufacturingDate"
                  type="date"
                  value={form.manufacturingDate}
                  onChange={updateField}
                />

                {/* EXPIRY DATE IS NOW REQUIRED */}
                <FormField
                  label="Expiry Date *"
                  name="expiryDate"
                  type="date"
                  min={form.manufacturingDate || undefined}
                  value={form.expiryDate}
                  onChange={updateField}
                  required
                />

                <FormField
                  label="Purchase Price (₹)"
                  name="purchasePrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.purchasePrice}
                  onChange={updateField}
                  placeholder="e.g. 11"
                />

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Supplier
                  </label>

                  <select
                    name="supplier"
                    value={form.supplier}
                    onChange={updateField}
                    className="input-field"
                  >
                    <option value="">Select supplier (optional)</option>

                    {suppliers.map((supplier) => (
                      <option key={supplier._id} value={supplier._id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>

                <FormField
                  label="Storage Location"
                  name="location"
                  value={form.location}
                  onChange={updateField}
                  placeholder="e.g. Shelf A1"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Notes
                </label>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={updateField}
                  rows="2"
                  className="input-field"
                  placeholder="Optional notes..."
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Add Stock Batch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    indigo: "bg-indigo-50 text-indigo-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>

        <div className={`rounded-xl p-2.5 ${colors[color]}`}>
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}

function FormField({
  label,
  name,
  value,
  onChange,
  type = "text",
  ...props
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>

      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        className="input-field"
        {...props}
      />
    </div>
  );
}
