
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Receipt, Plus, Trash2, Search, RefreshCw, ShoppingBag,
  IndianRupee, CheckCircle2, AlertCircle, X, UserRound, History
} from "lucide-react";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAuth } from "../context/AuthContext";

const getItems = (data, key) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const roundMoney = (value) =>
  Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const emptyItem = () => ({
  product: "",
  quantity: 1,
  discount: 0,
});

export default function Sales() {
  const { user, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("new");
  const [selectedSale, setSelectedSale] = useState(null);

  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    email: "",
  });

  const [items, setItems] = useState([emptyItem()]);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [amountPaid, setAmountPaid] = useState("");
  const [notes, setNotes] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [productResponse, salesResponse] = await Promise.all([
        api.get("/products?limit=100"),
        api.get("/sales?limit=100"),
      ]);

      setProducts(getItems(productResponse.data, "products"));
      setSales(getItems(salesResponse.data, "sales"));
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load sales data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Calculate subtotal, discount, tax and final bill.
  const calculations = useMemo(() => {
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;

    const calculatedItems = items.map((item) => {
      const product = products.find(
        (p) => p._id === item.product
      );

      const quantity = Math.max(0, Number(item.quantity) || 0);
      const discount = Math.max(0, Number(item.discount) || 0);
      const price = Number(product?.sellingPrice || 0);
      const taxRate = Number(product?.taxRate || 0);

      const gross = roundMoney(price * quantity);
      const taxable = roundMoney(Math.max(0, gross - discount));
      const tax = roundMoney(taxable * taxRate / 100);
      const lineTotal = roundMoney(taxable + tax);

      subtotal += gross;
      totalDiscount += discount;
      totalTax += tax;

      return {
        product,
        quantity,
        discount,
        price,
        taxRate,
        gross,
        tax,
        total: lineTotal,
      };
    });

    subtotal = roundMoney(subtotal);
    totalDiscount = roundMoney(totalDiscount);
    totalTax = roundMoney(totalTax);

    return {
      items: calculatedItems,
      subtotal,
      totalDiscount,
      totalTax,
      grandTotal: roundMoney(
        subtotal - totalDiscount + totalTax
      ),
    };
  }, [items, products]);

  // Payment calculations.
  const receivedAmount =
    amountPaid.trim() === ""
      ? paymentMethod === "Credit"
        ? 0
        : calculations.grandTotal
      : Math.max(0, Number(amountPaid) || 0);

  const appliedAmount = roundMoney(
    Math.min(receivedAmount, calculations.grandTotal)
  );

  const balanceDue = roundMoney(
    Math.max(0, calculations.grandTotal - appliedAmount)
  );

  const changeReturned =
    paymentMethod === "Cash"
      ? roundMoney(
          Math.max(0, receivedAmount - calculations.grandTotal)
        )
      : 0;

  const updateItem = (index, field, value) => {
    setItems((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const addItem = () => {
    setItems((previous) => [...previous, emptyItem()]);
  };

  const removeItem = (index) => {
    setItems((previous) =>
      previous.length === 1
        ? [emptyItem()]
        : previous.filter((_, i) => i !== index)
    );
  };

  const resetForm = () => {
    setCustomer({ name: "", phone: "", email: "" });
    setItems([emptyItem()]);
    setPaymentMethod("Cash");
    setAmountPaid("");
    setNotes("");
  };

  const completeSale = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const validItems = items.filter((item) => item.product);

    if (validItems.length === 0) {
      setError("Please select at least one product.");
      return;
    }

    for (const item of validItems) {
      const quantity = Number(item.quantity);
      const product = products.find(
        (p) => p._id === item.product
      );

      if (!Number.isInteger(quantity) || quantity <= 0) {
        setError("Enter a valid whole-number quantity.");
        return;
      }

      const gross = roundMoney(
        Number(product?.sellingPrice || 0) * quantity
      );

      const discount = Number(item.discount || 0);

      if (
        !Number.isFinite(discount) ||
        discount < 0 ||
        discount > gross
      ) {
        setError(
          `Discount must be between ₹0 and ${money(gross)} for ${product?.name || "this product"}.`
        );
        return;
      }
    }

    if (!Number.isFinite(receivedAmount) || receivedAmount < 0) {
      setError("Enter a valid amount received.");
      return;
    }

    if (
      paymentMethod !== "Cash" &&
      receivedAmount > calculations.grandTotal
    ) {
      setError(
        "Amount received cannot exceed the sale total for non-cash payments."
      );
      return;
    }

    setSubmitting(true);

    try {
      const response = await api.post("/sales", {
        customer,
        items: validItems.map((item) => ({
          product: item.product,
          quantity: Number(item.quantity),
          discount: Number(item.discount || 0),
        })),
        paymentMethod,
        amountReceived: receivedAmount,
        notes,
      });

      const invoice =
        response.data?.sale?.invoiceNumber || "New invoice";

      setSuccess(
        `${response.data?.message || "Sale completed successfully."} Invoice: ${invoice}`
      );

      resetForm();
      setActiveTab("history");
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to complete sale."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSales = sales.filter((sale) => {
    const query = search.toLowerCase();

    return (
      sale.invoiceNumber?.toLowerCase().includes(query) ||
      sale.customer?.name?.toLowerCase().includes(query) ||
      sale.customer?.phone?.toLowerCase().includes(query)
    );
  });

  const totalRevenue = sales.reduce(
    (sum, sale) => sum + Number(sale.grandTotal || 0),
    0
  );

  const paidRevenue = sales.reduce(
    (sum, sale) => sum + Number(sale.amountPaid || 0),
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
              <div className="flex items-center gap-2 text-blue-600">
                <Receipt size={20} />
                <span className="text-xs font-bold uppercase tracking-widest">
                  Sales Management
                </span>
              </div>

              <h1 className="mt-2 text-2xl font-bold text-slate-900">
                Sales & Billing
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Create customer sales and manage transaction history.
              </p>
            </div>

            <button
              onClick={fetchData}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SummaryCard
              title="Total Sales"
              value={sales.length}
              icon={ShoppingBag}
            />
            <SummaryCard
              title="Total Sales Value"
              value={money(totalRevenue)}
              icon={IndianRupee}
            />
            <SummaryCard
              title="Amount Collected"
              value={money(paidRevenue)}
              icon={CheckCircle2}
            />
          </div>

          <div className="mb-6 flex gap-2 border-b border-slate-200">
            <TabButton
              active={activeTab === "new"}
              onClick={() => setActiveTab("new")}
            >
              <Plus size={16} /> New Sale
            </TabButton>

            <TabButton
              active={activeTab === "history"}
              onClick={() => setActiveTab("history")}
            >
              <History size={16} /> Sales History
            </TabButton>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              {error}
              <button
                onClick={() => setError("")}
                className="ml-auto"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {success && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              {success}
              <button
                onClick={() => setSuccess("")}
                className="ml-auto"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">
              Loading sales data...
            </div>
          ) : activeTab === "new" ? (
            <form onSubmit={completeSale}>
              <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
                <div className="mb-5 flex items-center gap-2">
                  <UserRound className="text-blue-600" size={20} />
                  <h2 className="font-bold text-slate-900">
                    Customer Information
                  </h2>
                  <span className="text-xs text-slate-400">
                    (Optional for walk-in customers)
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Field label="Customer Name">
                    <input
                      className="input-field"
                      placeholder="Walk-in Customer"
                      value={customer.name}
                      onChange={(e) =>
                        setCustomer({
                          ...customer,
                          name: e.target.value,
                        })
                      }
                    />
                  </Field>

                  <Field label="Phone Number">
                    <input
                      className="input-field"
                      placeholder="Customer phone"
                      value={customer.phone}
                      onChange={(e) =>
                        setCustomer({
                          ...customer,
                          phone: e.target.value,
                        })
                      }
                    />
                  </Field>

                  <Field label="Email Address">
                    <input
                      type="email"
                      className="input-field"
                      placeholder="Customer email"
                      value={customer.email}
                      onChange={(e) =>
                        setCustomer({
                          ...customer,
                          email: e.target.value,
                        })
                      }
                    />
                  </Field>
                </div>
              </section>

              <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-slate-900">
                      Products & Items
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Prices and tax are loaded from product records.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addItem}
                    className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    <Plus size={16} /> Add Product
                  </button>
                </div>

                <div className="space-y-4">
                  {items.map((item, index) => {
                    const calculation = calculations.items[index];

                    return (
                      <div
                        key={index}
                        className="grid grid-cols-1 items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-12"
                      >
                        <div className="md:col-span-5">
                          <Field label={`Product ${index + 1}`}>
                            <select
                              className="input-field"
                              value={item.product}
                              onChange={(e) =>
                                updateItem(index, "product", e.target.value)
                              }
                              required
                            >
                              <option value="">Select product</option>
                              {products
                                .filter((p) => p.isActive !== false)
                                .map((product) => (
                                  <option
                                    key={product._id}
                                    value={product._id}
                                  >
                                    {product.name} ({product.sku || "No SKU"})
                                  </option>
                                ))}
                            </select>
                          </Field>
                        </div>

                        <div className="md:col-span-2">
                          <Field label="Quantity">
                            <input
                              type="number"
                              min="1"
                              step="1"
                              className="input-field"
                              value={item.quantity}
                              onChange={(e) =>
                                updateItem(index, "quantity", e.target.value)
                              }
                            />
                          </Field>
                        </div>

                        <div className="md:col-span-2">
                          <Field label="Discount (₹)">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="input-field"
                              value={item.discount}
                              onChange={(e) =>
                                updateItem(index, "discount", e.target.value)
                              }
                            />
                          </Field>
                        </div>

                        <div className="md:col-span-2">
                          <Field label="Unit Price">
                            <div className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700">
                              {money(calculation?.price)}
                            </div>
                          </Field>
                        </div>

                        <div className="flex items-center justify-between gap-3 md:col-span-1 md:justify-center">
                          <div className="text-sm font-semibold md:hidden">
                            {money(calculation?.total)}
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            title="Remove product"
                            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>

                        {calculation?.product && (
                          <div className="text-xs text-slate-500 md:col-span-12">
                            Tax: {calculation.taxRate}% · Line total:{" "}
                            <strong className="text-slate-800">
                              {money(calculation.total)}
                            </strong>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {products.length === 0 && (
                  <p className="mt-4 text-sm text-amber-600">
                    No products found. Add products before creating a sale.
                  </p>
                )}
              </section>

              <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
                  <h2 className="mb-5 font-bold text-slate-900">
                    Payment Details
                  </h2>

                  <div className="space-y-4">
                    <Field label="Payment Method">
                      <select
                        className="input-field"
                        value={paymentMethod}
                        onChange={(e) => {
                          const method = e.target.value;
                          setPaymentMethod(method);
                          setAmountPaid(method === "Credit" ? "0" : "");
                        }}
                      >
                        <option value="Cash">Cash</option>
                        <option value="Card">Card</option>
                        <option value="UPI">UPI</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Credit">Credit</option>
                      </select>
                    </Field>

                    <Field
                      label={
                        paymentMethod === "Cash"
                          ? "Cash Received (₹)"
                          : "Amount Received (₹)"
                      }
                    >
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="input-field"
                        placeholder={money(calculations.grandTotal)}
                        value={amountPaid}
                        onChange={(e) => setAmountPaid(e.target.value)}
                      />
                    </Field>

                    <Field label="Notes">
                      <textarea
                        rows="3"
                        className="input-field resize-none"
                        placeholder="Optional sale notes..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                      />
                    </Field>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
                  <h2 className="mb-5 font-bold text-slate-900">
                    Order Summary
                  </h2>

                  <div className="space-y-3 text-sm">
                    <TotalRow
                      label="Subtotal"
                      value={money(calculations.subtotal)}
                    />
                    <TotalRow
                      label="Discount"
                      value={`-${money(calculations.totalDiscount)}`}
                    />
                    <TotalRow
                      label="Tax"
                      value={money(calculations.totalTax)}
                    />

                    <div className="my-3 border-t border-dashed border-slate-200" />

                    <div className="flex items-center justify-between text-base font-bold text-slate-900">
                      <span>Grand Total</span>
                      <span className="text-xl text-blue-700">
                        {money(calculations.grandTotal)}
                      </span>
                    </div>

                    <TotalRow
                      label="Amount Received"
                      value={money(receivedAmount)}
                    />

                    <TotalRow
                      label="Amount Applied"
                      value={money(appliedAmount)}
                    />

                    {balanceDue > 0 && (
                      <TotalRow
                        label="Balance Due"
                        value={money(balanceDue)}
                      />
                    )}

                    {changeReturned > 0 && (
                      <div className="flex items-center justify-between rounded-xl bg-green-50 p-3 font-bold text-green-700">
                        <span>Change to Return</span>
                        <span>{money(changeReturned)}</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || products.length === 0}
                    className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <RefreshCw size={18} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={18} />
                    )}
                    {submitting ? "Processing Sale..." : "Complete Sale"}
                  </button>

                  <p className="mt-3 text-center text-xs text-slate-400">
                    Stock will be deducted automatically using FEFO.
                  </p>
                </div>
              </section>
            </form>
          ) : (
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <h2 className="font-bold text-slate-900">
                    Transaction History
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {sales.length} transactions recorded
                  </p>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    className="input-field pl-10"
                    placeholder="Search invoice or customer..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Invoice</th>
                      <th className="px-5 py-4">Customer</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Payment</th>
                      <th className="px-5 py-4">Total</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Details</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredSales.map((sale) => (
                      <tr key={sale._id} className="hover:bg-slate-50">
                        <td className="px-5 py-4 font-semibold text-blue-700">
                          {sale.invoiceNumber}
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-800">
                            {sale.customer?.name || "Walk-in Customer"}
                          </p>
                          <p className="text-xs text-slate-400">
                            {sale.customer?.phone || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {sale.saleDate
                            ? new Date(sale.saleDate).toLocaleDateString("en-IN")
                            : "—"}
                        </td>

                        <td className="px-5 py-4">
                          <p>{sale.paymentMethod}</p>
                          <p className="text-xs text-slate-400">
                            {sale.paymentStatus}
                          </p>
                        </td>

                        <td className="px-5 py-4 font-bold text-slate-800">
                          {money(sale.grandTotal)}
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                            {sale.saleStatus}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <button
                            onClick={() => setSelectedSale(sale)}
                            className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredSales.length === 0 && (
                      <tr>
                        <td
                          colSpan="7"
                          className="px-5 py-12 text-center text-slate-400"
                        >
                          No sales transactions found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {selectedSale && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4">
              <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 p-5">
                  <div>
                    <h2 className="font-bold text-slate-900">
                      Sale Details
                    </h2>
                    <p className="mt-1 text-xs text-blue-600">
                      {selectedSale.invoiceNumber}
                    </p>
                  </div>

                  <button
                    onClick={() => setSelectedSale(null)}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-5 p-5">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-400">Customer</p>
                      <p className="mt-1 font-semibold">
                        {selectedSale.customer?.name || "Walk-in Customer"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Payment</p>
                      <p className="mt-1 font-semibold">
                        {selectedSale.paymentMethod} · {selectedSale.paymentStatus}
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-[450px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500">
                        <tr>
                          <th className="p-3">Product</th>
                          <th className="p-3">Batch</th>
                          <th className="p-3">Qty</th>
                          <th className="p-3">Total</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {(selectedSale.items || []).map((item, index) => (
                          <tr key={index}>
                            <td className="p-3">
                              {item.product?.name || "Product"}
                            </td>
                            <td className="p-3">
                              {item.batch?.batchNumber || "—"}
                            </td>
                            <td className="p-3">{item.quantity}</td>
                            <td className="p-3 font-semibold">
                              {money(item.subtotal)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="ml-auto max-w-xs space-y-2 text-sm">
                    <TotalRow
                      label="Subtotal"
                      value={money(selectedSale.subtotal)}
                    />
                    <TotalRow
                      label="Discount"
                      value={money(selectedSale.totalDiscount)}
                    />
                    <TotalRow
                      label="Tax"
                      value={money(selectedSale.totalTax)}
                    />

                    <div className="border-t border-slate-200 pt-3">
                      <TotalRow
                        label="Grand Total"
                        value={money(selectedSale.grandTotal)}
                        bold
                      />
                      <TotalRow
                        label="Amount Paid"
                        value={money(selectedSale.amountPaid)}
                      />
                      <TotalRow
                        label="Amount Received"
                        value={money(
                          selectedSale.amountReceived ??
                          selectedSale.amountPaid
                        )}
                      />

                      {Number(selectedSale.changeReturned || 0) > 0 && (
                        <TotalRow
                          label="Change Returned"
                          value={money(selectedSale.changeReturned)}
                        />
                      )}

                      {Number(selectedSale.grandTotal || 0) >
                        Number(selectedSale.amountPaid || 0) && (
                        <TotalRow
                          label="Balance Due"
                          value={money(
                            Number(selectedSale.grandTotal || 0) -
                            Number(selectedSale.amountPaid || 0)
                          )}
                        />
                      )}
                    </div>
                  </div>

                  {selectedSale.notes && (
                    <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                      Notes: {selectedSale.notes}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-4 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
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

function TotalRow({ label, value, bold = false }) {
  return (
    <div
      className={`flex items-center justify-between gap-3 ${
        bold ? "font-bold text-slate-900" : "text-slate-500"
      }`}
    >
      <span>{label}</span>
      <span className={bold ? "text-lg" : "font-semibold text-slate-800"}>
        {value}
      </span>
    </div>
  );
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
        active
          ? "border-blue-600 text-blue-700"
          : "border-transparent text-slate-500 hover:text-slate-800"
      }`}
    >
      {children}
    </button>
  );
}
