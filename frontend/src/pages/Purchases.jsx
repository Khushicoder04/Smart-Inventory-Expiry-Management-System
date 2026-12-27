
import { useCallback, useEffect, useState } from "react";
import {
  Plus, Search, ShoppingCart, X, Eye, PackageCheck,
  RefreshCw, Truck, CalendarDays, IndianRupee
} from "lucide-react";
import api from "../services/api";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAuth } from "../context/AuthContext";

const emptyItem = {
  product: "",
  batchNumber: "",
  orderedQuantity: 1,
  purchasePrice: 0,
  discount: 0,
  taxRate: 0
};

const getList = (data, key) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

export default function Purchases() {
  const { user, logout } = useAuth();

  // Sidebar collapse state
  const [collapsed, setCollapsed] = useState(false);

  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    supplier: "",
    expectedDeliveryDate: "",
    shippingCharges: 0,
    notes: "",
    items: [{ ...emptyItem }]
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [purchaseRes, supplierRes, productRes] = await Promise.all([
        api.get("/purchases", {
          params: {
            search: search || undefined,
            purchaseStatus: statusFilter || undefined,
            limit: 100
          }
        }),
        api.get("/suppliers", { params: { limit: 100 } }),
        api.get("/products", { params: { limit: 100 } })
      ]);

      setPurchases(getList(purchaseRes.data, "purchases"));
      setSuppliers(getList(supplierRes.data, "suppliers"));
      setProducts(getList(productRes.data, "products"));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load purchase data.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const updateItem = (index, field, value) => {
    setForm((previous) => ({
      ...previous,
      items: previous.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const selectProduct = (index, productId) => {
    const product = products.find((p) => p._id === productId);

    setForm((previous) => ({
      ...previous,
      items: previous.items.map((item, i) =>
        i === index
          ? {
              ...item,
              product: productId,
              purchasePrice: product?.purchasePrice ?? 0,
              taxRate: product?.taxRate ?? 0
            }
          : item
      )
    }));
  };

  const addItem = () => {
    setForm((previous) => ({
      ...previous,
      items: [...previous.items, { ...emptyItem }]
    }));
  };

  const removeItem = (index) => {
    setForm((previous) => ({
      ...previous,
      items: previous.items.filter((_, i) => i !== index)
    }));
  };

  const calculateTotal = () => {
    return form.items.reduce((sum, item) => {
      const subtotal =
        Number(item.orderedQuantity) * Number(item.purchasePrice);
      const discount = subtotal * Number(item.discount || 0) / 100;
      const taxable = subtotal - discount;
      const tax = taxable * Number(item.taxRate || 0) / 100;
      return sum + taxable + tax;
    }, 0) + Number(form.shippingCharges || 0);
  };

  const createPurchase = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.supplier) {
      setError("Please select a supplier.");
      return;
    }

    if (!form.items.length || form.items.some((item) =>
      !item.product ||
      !item.batchNumber.trim() ||
      Number(item.orderedQuantity) <= 0 ||
      Number(item.purchasePrice) < 0
    )) {
      setError("Complete every product, batch number, quantity and price.");
      return;
    }

    try {
      setSaving(true);

      await api.post("/purchases", {
        supplier: form.supplier,
        expectedDeliveryDate: form.expectedDeliveryDate || undefined,
        shippingCharges: Number(form.shippingCharges || 0),
        notes: form.notes,
        items: form.items.map((item) => ({
          product: item.product,
          batchNumber: item.batchNumber.trim(),
          orderedQuantity: Number(item.orderedQuantity),
          purchasePrice: Number(item.purchasePrice),
          discount: Number(item.discount || 0),
          taxRate: Number(item.taxRate || 0)
        }))
      });

      setModalOpen(false);
      setForm({
        supplier: "",
        expectedDeliveryDate: "",
        shippingCharges: 0,
        notes: "",
        items: [{ ...emptyItem }]
      });
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create purchase order.");
    } finally {
      setSaving(false);
    }
  };

  const viewPurchase = async (id) => {
    try {
      const response = await api.get(`/purchases/${id}`);
      setSelectedPurchase(response.data.purchase || response.data);
      setDetailOpen(true);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load purchase details.");
    }
  };

  const [receivingPurchase, setReceivingPurchase] = useState(null);
  const [receivingItems, setReceivingItems] = useState([]);
  const [receivingError, setReceivingError] = useState("");

  const openReceive = (purchase) => {
    setReceivingError("");
    setReceivingPurchase(purchase);

    setReceivingItems(
      (purchase.items || [])
        .filter((item) => Number(item.receivedQuantity || 0) < Number(item.orderedQuantity || 0))
        .map((item) => ({
          itemId: item._id,
          productName: item.product?.name || "Product",
          remaining: Number(item.orderedQuantity || 0) - Number(item.receivedQuantity || 0),
          receivedQuantity: Number(item.orderedQuantity || 0) - Number(item.receivedQuantity || 0),
          batchNumber: item.batchNumber || "",
          manufacturingDate: "",
          expiryDate: "",
          location: "Main Warehouse"
        }))
    );
  };

  const updateReceivingItem = (index, field, value) => {
    setReceivingItems((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const receiveStock = async (e) => {
    e.preventDefault();
    setReceivingError("");

    if (!receivingItems.length || receivingItems.some((item) =>
      !item.batchNumber.trim() ||
      !item.expiryDate ||
      Number(item.receivedQuantity) <= 0 ||
      Number(item.receivedQuantity) > item.remaining
    )) {
      setReceivingError("Enter valid batch numbers, expiry dates and quantities.");
      return;
    }

    try {
      setSaving(true);

      await api.post(`/purchase-receiving/${receivingPurchase._id}/receive`, {
        items: receivingItems.map((item) => ({
          itemId: item.itemId,
          receivedQuantity: Number(item.receivedQuantity),
          batchNumber: item.batchNumber.trim(),
          expiryDate: item.expiryDate,
          manufacturingDate: item.manufacturingDate || undefined,
          location: item.location
        }))
      });

      setReceivingPurchase(null);
      await fetchData();
    } catch (err) {
      setReceivingError(err.response?.data?.message || "Stock receiving failed.");
    } finally {
      setSaving(false);
    }
  };

  const totalValue = purchases.reduce(
    (sum, purchase) => sum + Number(purchase.grandTotal || 0),
    0
  );

  return (
  <div className="flex min-h-screen bg-slate-50">
    <Sidebar
      collapsed={collapsed}
      setCollapsed={setCollapsed}
      user={user}
      onLogout={logout}
    />

    <div className="min-w-0 flex-1">
      <Topbar user={user} />

      <main className="p-5 md:p-8">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-1 text-sm text-slate-500">
                Inventory Management / Purchases
              </p>
              <h1 className="text-2xl font-bold text-slate-900">
                Purchase Management
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage purchase orders and incoming stock.
              </p>
            </div>

            <button
              onClick={() => {
                setError("");
                setModalOpen(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus size={18} /> Create Purchase Order
            </button>
          </div>

          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Total Orders</p>
                  <h2 className="mt-2 text-3xl font-bold text-slate-900">
                    {purchases.length}
                  </h2>
                </div>
                <ShoppingCart className="text-blue-600" size={25} />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Pending Orders</p>
                  <h2 className="mt-2 text-3xl font-bold text-amber-600">
                    {purchases.filter((p) =>
                      ["Draft", "Ordered", "Partially Received"].includes(p.purchaseStatus)
                    ).length}
                  </h2>
                </div>
                <Truck className="text-amber-500" size={25} />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Purchase Value</p>
                  <h2 className="mt-2 text-2xl font-bold text-emerald-600">
                    {money(totalValue)}
                  </h2>
                </div>
                <IndianRupee className="text-emerald-600" size={25} />
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
              <div>
                <h2 className="font-semibold text-slate-900">Purchase Orders</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Track supplier orders and stock receipts.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search order..."
                    className="w-48 rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="Draft">Draft</option>
                  <option value="Ordered">Ordered</option>
                  <option value="Partially Received">Partially Received</option>
                  <option value="Received">Received</option>
                  <option value="Cancelled">Cancelled</option>
                </select>

                <button onClick={fetchData} className="rounded-xl border border-slate-200 p-2.5 text-slate-600">
                  <RefreshCw size={17} />
                </button>
              </div>
            </div>

            {error && !modalOpen && (
              <p className="m-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>
            )}

            {loading ? (
              <div className="p-12 text-center text-slate-500">Loading purchases...</div>
            ) : purchases.length === 0 ? (
              <div className="p-14 text-center">
                <ShoppingCart size={38} className="mx-auto mb-3 text-slate-300" />
                <h3 className="font-semibold text-slate-700">No purchase orders yet</h3>
                <p className="mt-1 text-sm text-slate-500">Create your first purchase order.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Order Number</th>
                      <th className="px-5 py-4">Supplier</th>
                      <th className="px-5 py-4">Order Date</th>
                      <th className="px-5 py-4">Total</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {purchases.map((purchase) => (
                      <tr key={purchase._id} className="hover:bg-slate-50">
                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {purchase.purchaseOrderNumber || "—"}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {purchase.supplier?.name || "Unknown Supplier"}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {purchase.orderDate ? new Date(purchase.orderDate).toLocaleDateString("en-IN") : "—"}
                        </td>
                        <td className="px-5 py-4 font-medium text-slate-800">
                          {money(purchase.grandTotal)}
                        </td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                            purchase.purchaseStatus === "Received"
                              ? "bg-emerald-50 text-emerald-700"
                              : purchase.purchaseStatus === "Cancelled"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-700"
                          }`}>
                            {purchase.purchaseStatus || "Unknown"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => viewPurchase(purchase._id)}
                              title="View details"
                              className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                            >
                              <Eye size={17} />
                            </button>

                            {!["Received", "Cancelled", "Draft"].includes(purchase.purchaseStatus) && (
                              <button
                                onClick={() => openReceive(purchase)}
                                title="Receive stock"
                                className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"
                              >
                                <PackageCheck size={17} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Create Purchase Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Create Purchase Order</h2>
                <p className="mt-1 text-xs text-slate-500">Add supplier and purchase items.</p>
              </div>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-2 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={createPurchase} className="space-y-5 p-5">
              {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</div>}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Supplier *</label>
                  <select
                    required
                    value={form.supplier}
                    onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select supplier</option>
                    {suppliers.filter((s) => s.isActive !== false).map((s) => (
                      <option key={s._id} value={s._id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">Expected Delivery</label>
                  <input
                    type="date"
                    value={form.expectedDeliveryDate}
                    onChange={(e) => setForm({ ...form, expectedDeliveryDate: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-semibold text-slate-800">Purchase Items</h3>
                  <button type="button" onClick={addItem} className="flex items-center gap-1 text-sm font-medium text-blue-600">
                    <Plus size={16} /> Add Item
                  </button>
                </div>

                <div className="space-y-4">
                  {form.items.map((item, index) => (
                    <div key={index} className="rounded-xl border border-slate-200 p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-sm font-semibold text-slate-700">Item {index + 1}</p>
                        {form.items.length > 1 && (
                          <button type="button" onClick={() => removeItem(index)} className="text-red-500">
                            <X size={17} />
                          </button>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <div className="sm:col-span-2 lg:col-span-3">
                          <label className="mb-1 block text-xs font-medium text-slate-600">Product *</label>
                          <select
                            required
                            value={item.product}
                            onChange={(e) => selectProduct(index, e.target.value)}
                            className="input-field"
                          >
                            <option value="">Select product</option>
                            {products.filter((p) => p.isActive !== false).map((p) => (
                              <option key={p._id} value={p._id}>
                                {p.name} ({p.sku})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">Batch Number *</label>
                          <input
                            required
                            value={item.batchNumber}
                            onChange={(e) => updateItem(index, "batchNumber", e.target.value)}
                            className="input-field"
                            placeholder="e.g. MAG-002"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">Quantity *</label>
                          <input
                            required
                            type="number"
                            min="1"
                            value={item.orderedQuantity}
                            onChange={(e) => updateItem(index, "orderedQuantity", e.target.value)}
                            className="input-field"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">Purchase Price (₹) *</label>
                          <input
                            required
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.purchasePrice}
                            onChange={(e) => updateItem(index, "purchasePrice", e.target.value)}
                            className="input-field"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">Discount (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={item.discount}
                            onChange={(e) => updateItem(index, "discount", e.target.value)}
                            className="input-field"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-600">Tax (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={item.taxRate}
                            onChange={(e) => updateItem(index, "taxRate", e.target.value)}
                            className="input-field"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Shipping Charges (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.shippingCharges}
                    onChange={(e) => setForm({ ...form, shippingCharges: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">Notes</label>
                  <input
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="input-field"
                    placeholder="Optional notes"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50 p-4">
                <span className="text-sm font-medium text-slate-600">Estimated Order Total</span>
                <span className="text-xl font-bold text-blue-700">{money(calculateTotal())}</span>
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border px-5 py-2.5 text-sm">
                  Cancel
                </button>
                <button disabled={saving} className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                  {saving ? "Creating..." : "Create Purchase Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Purchase Details Modal */}
      {detailOpen && selectedPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="font-bold text-slate-900">Purchase Details</h2>
                <p className="mt-1 text-xs text-slate-500">{selectedPurchase.purchaseOrderNumber}</p>
              </div>
              <button onClick={() => setDetailOpen(false)}><X size={20} /></button>
            </div>

            <div className="space-y-4 p-5">
              <p className="text-sm text-slate-600">
                Supplier: <strong>{selectedPurchase.supplier?.name || "Unknown Supplier"}</strong>
              </p>

              {(selectedPurchase.items || []).map((item, index) => (
                <div key={item._id || index} className="flex flex-wrap justify-between gap-2 rounded-xl border p-4 text-sm">
                  <div>
                    <p className="font-semibold text-slate-800">{item.product?.name || "Product"}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ordered: {item.orderedQuantity} · Received: {item.receivedQuantity || 0}
                    </p>
                  </div>
                  <p className="font-semibold">{money(item.subtotal)}</p>
                </div>
              ))}

              <div className="flex justify-between border-t pt-4 font-bold">
                <span>Grand Total</span>
                <span>{money(selectedPurchase.grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Receive Stock Modal */}
      {receivingPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="font-bold text-slate-900">Receive Purchase Stock</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {receivingPurchase.purchaseOrderNumber}
                </p>
              </div>
              <button onClick={() => setReceivingPurchase(null)}><X size={20} /></button>
            </div>

            <form onSubmit={receiveStock} className="space-y-4 p-5">
              {receivingError && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{receivingError}</p>
              )}

              {receivingItems.map((item, index) => (
                <div key={item.itemId} className="rounded-xl border p-4">
                  <h3 className="mb-3 font-semibold text-slate-800">{item.productName}</h3>
                  <p className="mb-3 text-xs text-slate-500">Remaining to receive: {item.remaining}</p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium">Received Quantity</label>
                      <input
                        type="number"
                        min="1"
                        max={item.remaining}
                        required
                        value={item.receivedQuantity}
                        onChange={(e) => updateReceivingItem(index, "receivedQuantity", e.target.value)}
                        className="input-field"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium">Batch Number</label>
                      <input
                        required
                        value={item.batchNumber}
                        onChange={(e) => updateReceivingItem(index, "batchNumber", e.target.value)}
                        className="input-field"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium">Manufacturing Date</label>
                      <input
                        type="date"
                        value={item.manufacturingDate}
                        onChange={(e) => updateReceivingItem(index, "manufacturingDate", e.target.value)}
                        className="input-field"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium">Expiry Date *</label>
                      <input
                        type="date"
                        required
                        value={item.expiryDate}
                        onChange={(e) => updateReceivingItem(index, "expiryDate", e.target.value)}
                        className="input-field"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium">Warehouse Location</label>
                      <input
                        value={item.location}
                        onChange={(e) => updateReceivingItem(index, "location", e.target.value)}
                        className="input-field"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex justify-end gap-3 border-t pt-4">
                <button type="button" onClick={() => setReceivingPurchase(null)} className="rounded-xl border px-5 py-2.5 text-sm">
                  Cancel
                </button>
                <button disabled={saving} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                  {saving ? "Receiving..." : "Confirm Stock Receipt"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
