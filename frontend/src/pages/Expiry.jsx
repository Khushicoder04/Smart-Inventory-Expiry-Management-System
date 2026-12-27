
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Search,
  RefreshCw,
  Package,
  Clock,
  AlertCircle,
  CheckCircle2,
  Filter,
  Eye,
} from "lucide-react";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAuth } from "../context/AuthContext";

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const getDaysLeft = (date) => {
  if (!date) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(date);
  expiry.setHours(0, 0, 0, 0);

  return Math.ceil((expiry - today) / 86400000);
};

const getExpiryStatus = (date) => {
  const days = getDaysLeft(date);

  if (days === null) return "Unknown";
  if (days < 0) return "Expired";
  if (days <= 7) return "Critical";
  if (days <= 30) return "Warning";
  if (days <= 90) return "Upcoming";
  return "Safe";
};

const getStatusStyle = (status) => {
  const styles = {
    Expired: "bg-red-100 text-red-700",
    Critical: "bg-orange-100 text-orange-700",
    Warning: "bg-amber-100 text-amber-700",
    Upcoming: "bg-blue-100 text-blue-700",
    Safe: "bg-emerald-100 text-emerald-700",
    Unknown: "bg-slate-100 text-slate-600",
  };

  return styles[status] || styles.Unknown;
};

const getArray = (data) => {
  if (Array.isArray(data?.batches)) return data.batches;
  if (Array.isArray(data?.data?.batches)) return data.data.batches;
  if (Array.isArray(data)) return data;
  return [];
};

const getProduct = (batch) => {
  return typeof batch.product === "object" && batch.product !== null
    ? batch.product
    : null;
};

const getBatchNumber = (batch) => {
  const number = batch.batchNumber;

  if (!number) return "Not assigned";

  // Avoid showing a MongoDB ObjectId as a batch number.
  if (/^[a-f0-9]{24}$/i.test(String(number))) {
    return "Batch number unavailable";
  }

  return number;
};

const formatDate = (date) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function Expiry() {
  const { user, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedBatch, setSelectedBatch] = useState(null);

  const fetchBatches = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/batches?limit=100");

      setBatches(getArray(response.data));
    } catch (err) {
      console.error("Expiry batches error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load expiry information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, []);

  const enrichedBatches = useMemo(() => {
    return batches.map((batch) => {
      const product = getProduct(batch);

      const quantity = Number(batch.availableQuantity || 0);

      const purchasePrice = Number(
        batch.purchasePrice ?? product?.purchasePrice ?? 0
      );

      return {
        ...batch,
        productData: product,
        daysLeft: getDaysLeft(batch.expiryDate),
        expiryStatus: getExpiryStatus(batch.expiryDate),
        stockValue: quantity * purchasePrice,
      };
    });
  }, [batches]);

 const activeBatches = enrichedBatches;

  const filteredBatches = useMemo(() => {
    return activeBatches.filter((batch) => {
      const productName = batch.productData?.name || "";
      const sku = batch.productData?.sku || "";
      const batchNumber = getBatchNumber(batch);
      const supplierName = batch.supplier?.name || "";

      const searchText = [
        productName,
        sku,
        batchNumber,
        supplierName,
      ]
        .join(" ")
        .toLowerCase();

      return (
        searchText.includes(search.toLowerCase()) &&
        (filter === "All" || batch.expiryStatus === filter)
      );
    });
  }, [activeBatches, search, filter]);

  const expiredCount = activeBatches.filter(
    (b) => b.expiryStatus === "Expired"
  ).length;

  const criticalCount = activeBatches.filter(
    (b) => b.expiryStatus === "Critical"
  ).length;

  const warningCount = activeBatches.filter(
    (b) => b.expiryStatus === "Warning"
  ).length;

  const upcomingCount = activeBatches.filter(
    (b) => b.expiryStatus === "Upcoming"
  ).length;

  const expiredQuantity = activeBatches
    .filter((b) => b.expiryStatus === "Expired")
    .reduce(
      (total, batch) => total + Number(batch.availableQuantity || 0),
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

        <main className="space-y-6 p-5 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
                Inventory / Expiry Alerts
              </div>

              <h1 className="text-2xl font-bold text-slate-900">
                Expiry Alerts
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Monitor expiring stock and prevent inventory losses.
              </p>
            </div>

            <button
              onClick={fetchBatches}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              title="Expired Batches"
              value={expiredCount}
              subtitle={`${expiredQuantity} units in expired batches`}
              icon={<AlertCircle size={21} />}
              color="red"
            />

            <SummaryCard
              title="Critical"
              value={criticalCount}
              subtitle="Expiring within 7 days"
              icon={<AlertTriangle size={21} />}
              color="orange"
            />

            <SummaryCard
              title="Expiring Soon"
              value={warningCount}
              subtitle="Expiring within 8–30 days"
              icon={<Clock size={21} />}
              color="amber"
            />

            <SummaryCard
              title="Upcoming"
              value={upcomingCount}
              subtitle="Expiring within 31–90 days"
              icon={<CalendarDays size={21} />}
              color="blue"
            />
          </div>

          {(expiredCount > 0 || criticalCount > 0) && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
              <AlertTriangle className="mt-0.5 shrink-0 text-red-600" size={21} />

              <div>
                <h3 className="font-semibold text-red-800">
                  Immediate attention required
                </h3>

                <p className="mt-1 text-sm text-red-700">
                  You have {expiredCount} expired batches and {criticalCount} batches
                  expiring within 7 days.
                </p>
              </div>
            </div>
          )}

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-bold text-slate-900">
                  Batch Expiry Overview
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Track expiry dates for individual inventory batches.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search product or batch..."
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 sm:w-64"
                  />
                </div>

                <div className="relative">
                  <Filter
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm outline-none focus:border-blue-500 sm:w-44"
                  >
                    <option value="All">All Status</option>
                    <option value="Expired">Expired</option>
                    <option value="Critical">Critical</option>
                    <option value="Warning">Warning</option>
                    <option value="Upcoming">Upcoming</option>
                    <option value="Safe">Safe</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    {[
                      "Product",
                      "Batch No.",
                      "Expiry Date",
                      "Days Left",
                      "Available Stock",
                      "Stock Value",
                      "Status",
                      "Action",
                    ].map((heading) => (
                      <th key={heading} className="px-5 py-4 font-semibold">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan="8" className="px-5 py-14 text-center text-slate-500">
                        Loading expiry information...
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan="8" className="px-5 py-14 text-center">
                        <p className="mb-3 text-red-600">{error}</p>
                        <button
                          onClick={fetchBatches}
                          className="rounded-lg bg-blue-600 px-4 py-2 text-white"
                        >
                          Try Again
                        </button>
                      </td>
                    </tr>
                  ) : filteredBatches.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-5 py-14 text-center">
                        <Package size={35} className="mx-auto mb-3 text-slate-300" />
                        <p className="font-semibold text-slate-700">
                          No active batches found
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredBatches.map((batch) => {
                      const status = batch.expiryStatus;

                      return (
                        <tr key={batch._id} className="transition hover:bg-slate-50">
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-800">
                              {batch.productData?.name || "Product unavailable"}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {batch.productData?.sku || "No SKU"}
                            </p>
                          </td>

                          <td className="px-5 py-4 font-medium text-slate-700">
                            {getBatchNumber(batch)}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {formatDate(batch.expiryDate)}
                          </td>

                          <td className="px-5 py-4 font-semibold text-slate-700">
                            {batch.daysLeft < 0
                              ? `${Math.abs(batch.daysLeft)} days ago`
                              : batch.daysLeft === 0
                              ? "Today"
                              : `${batch.daysLeft} days`}
                          </td>

                          <td className="px-5 py-4 font-medium text-slate-700">
                            {batch.availableQuantity}
                          </td>

                          <td className="px-5 py-4 font-medium text-slate-700">
                            {money(batch.stockValue)}
                          </td>

                          <td className="px-5 py-4">
                            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(status)}`}>
                              {status}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={() => setSelectedBatch(batch)}
                              className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                              title="View details"
                            >
                              <Eye size={17} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              Showing {filteredBatches.length} active batches
            </div>
          </section>

          <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
            <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-blue-600" />

            <div>
              <h3 className="font-semibold text-blue-900">
                Inventory handling reminder
              </h3>

              <p className="mt-1 text-sm text-blue-800">
                Prioritize batches with earlier expiry dates (FEFO).
                Expired stock should be segregated and handled according
                to your organization's inventory policy.
              </p>
            </div>
          </div>
        </main>
      </div>

      {selectedBatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setSelectedBatch(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Batch Details
                </h2>
                <p className="text-sm text-slate-500">
                  {getBatchNumber(selectedBatch)}
                </p>
              </div>

              <button
                onClick={() => setSelectedBatch(null)}
                className="rounded-lg px-3 py-2 text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <Detail label="Product" value={selectedBatch.productData?.name || "Product unavailable"} />
              <Detail label="SKU" value={selectedBatch.productData?.sku || "—"} />
              <Detail label="Batch Number" value={getBatchNumber(selectedBatch)} />
              <Detail label="Manufacturing Date" value={formatDate(selectedBatch.manufacturingDate)} />
              <Detail label="Expiry Date" value={formatDate(selectedBatch.expiryDate)} />
              <Detail label="Received Quantity" value={selectedBatch.receivedQuantity ?? "—"} />
              <Detail label="Available Quantity" value={selectedBatch.availableQuantity ?? "—"} />
              <Detail label="Supplier" value={selectedBatch.supplier?.name || "—"} />
              <Detail label="Location" value={selectedBatch.location || "—"} />
              <Detail label="Purchase Price" value={money(selectedBatch.purchasePrice ?? selectedBatch.productData?.purchasePrice)} />
              <Detail label="Stock Value" value={money(selectedBatch.stockValue)} />
              <Detail label="Status" value={selectedBatch.expiryStatus} />
            </div>

            {selectedBatch.notes && (
              <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
                <p className="font-semibold text-slate-700">Notes</p>
                <p className="mt-1 text-slate-600">{selectedBatch.notes}</p>
              </div>
            )}

            <button
              onClick={() => setSelectedBatch(null)}
              className="mt-6 w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, subtitle, icon, color }) {
  const colors = {
    red: "bg-red-50 text-red-600",
    orange: "bg-orange-50 text-orange-600",
    amber: "bg-amber-50 text-amber-600",
    blue: "bg-blue-50 text-blue-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-2 text-3xl font-bold text-slate-900">{value}</h3>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className={`rounded-xl p-3 ${colors[color]}`}>{icon}</div>
      </div>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words font-semibold text-slate-800">{value}</p>
    </div>
  );
}
