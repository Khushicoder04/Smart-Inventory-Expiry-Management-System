
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  TrendingUp,
  ShoppingCart,
  Package,
  Download,
  RefreshCw,
  CalendarDays,
  IndianRupee,
  AlertTriangle,
  Boxes,
  FileSpreadsheet,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAuth } from "../context/AuthContext";

const COLORS = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN");

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const getArray = (response, key) => {
  const data = response?.data?.data || response?.data;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data?.[key])) return data.data[key];

  return [];
};

const getDateValue = (item) =>
  item.saleDate || item.createdAt || item.purchaseDate || item.date;

const isWithinRange = (dateValue, startDate, endDate) => {
  if (!dateValue) return false;

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return false;

  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T23:59:59.999`);

  return date >= start && date <= end;
};

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 break-words text-2xl font-bold text-slate-900">
            {value}
          </h3>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>

        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function EmptyChart({ message }) {
  return (
    <div className="flex h-full items-center justify-center text-sm text-slate-400">
      {message}
    </div>
  );
}

export default function Reports() {
  const { user, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [products, setProducts] = useState([]);
  const [batches, setBatches] = useState([]);
  const [dashboard, setDashboard] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const today = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(today.getDate() - 29);

  const toInputDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const [startDate, setStartDate] = useState(toInputDate(thirtyDaysAgo));
  const [endDate, setEndDate] = useState(toInputDate(today));

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.allSettled([
        api.get("/sales?limit=100"),
        api.get("/purchases?limit=100"),
        api.get("/products?limit=100"),
        api.get("/batches?limit=100"),
        api.get("/dashboard/stats"),
      ]);

      const failed = results
        .map((result, index) => ({ result, index }))
        .filter(({ result }) => result.status === "rejected");

      if (failed.length === results.length) {
        throw new Error("Unable to load reports. Please check your backend.");
      }

      const read = (index) =>
        results[index].status === "fulfilled"
          ? results[index].value
          : null;

      setSales(getArray(read(0), "sales"));
      setPurchases(getArray(read(1), "purchases"));
      setProducts(getArray(read(2), "products"));
      setBatches(getArray(read(3), "batches"));

      const dashboardResponse = read(4);
      const dashboardData =
        dashboardResponse?.data?.data ||
        dashboardResponse?.data?.stats ||
        dashboardResponse?.data ||
        {};

      setDashboard(dashboardData);

      if (failed.length > 0) {
        setError(
          "Some report data could not be loaded. Check that all backend routes are available."
        );
      }
    } catch (err) {
      setError(
        err.message ||
          err.response?.data?.message ||
          "Unable to load reports."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const filteredSales = useMemo(
    () =>
      sales.filter((sale) =>
        isWithinRange(getDateValue(sale), startDate, endDate)
      ),
    [sales, startDate, endDate]
  );

  const filteredPurchases = useMemo(
    () =>
      purchases.filter((purchase) =>
        isWithinRange(getDateValue(purchase), startDate, endDate)
      ),
    [purchases, startDate, endDate]
  );

  const totalRevenue = filteredSales.reduce(
    (sum, sale) => sum + Number(sale.grandTotal || 0),
    0
  );

  const totalPurchaseAmount = filteredPurchases.reduce(
    (sum, purchase) => sum + Number(purchase.grandTotal || 0),
    0
  );

  const totalTransactions = filteredSales.length;
  const averageSale =
    totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

  const salesChartData = useMemo(() => {
    const grouped = {};

    filteredSales.forEach((sale) => {
      const date = getDateValue(sale);
      if (!date) return;

      const key = new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });

      if (!grouped[key]) {
        grouped[key] = { date: key, revenue: 0, transactions: 0 };
      }

      grouped[key].revenue += Number(sale.grandTotal || 0);
      grouped[key].transactions += 1;
    });

    return Object.values(grouped);
  }, [filteredSales]);

  const purchaseChartData = useMemo(() => {
    const grouped = {};

    filteredPurchases.forEach((purchase) => {
      const date = getDateValue(purchase);
      if (!date) return;

      const key = new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });

      if (!grouped[key]) {
        grouped[key] = { date: key, purchases: 0 };
      }

      grouped[key].purchases += Number(purchase.grandTotal || 0);
    });

    return Object.values(grouped);
  }, [filteredPurchases]);

  const paymentChartData = useMemo(() => {
    const grouped = {};

    filteredSales.forEach((sale) => {
      const method = sale.paymentMethod || "Other";

      grouped[method] = (grouped[method] || 0) + 1;
    });

    return Object.entries(grouped).map(([name, value]) => ({
      name,
      value,
    }));
  }, [filteredSales]);

  const inventoryValue = batches.reduce((sum, batch) => {
    return (
      sum +
      Number(batch.availableQuantity || 0) *
        Number(batch.purchasePrice || 0)
    );
  }, 0);

  const lowStockCount = Number(
    dashboard.lowStockProducts ?? dashboard.lowStockCount ?? 0
  );

  const expiredCount = Number(
    dashboard.expiredBatchCount ?? 0
  );

  const expiringCount = Number(
    dashboard.expiringBatchCount ?? 0
  );

  const exportCSV = () => {
    const rows = [
      [
        "Report Type",
        "Reference",
        "Date",
        "Customer / Supplier",
        "Amount",
        "Status",
      ],
    ];

    filteredSales.forEach((sale) => {
      rows.push([
        "Sale",
        sale.invoiceNumber || sale._id || "",
        formatDate(getDateValue(sale)),
        sale.customer?.name || "Walk-in customer",
        Number(sale.grandTotal || 0),
        sale.saleStatus || sale.paymentStatus || "",
      ]);
    });

    filteredPurchases.forEach((purchase) => {
      rows.push([
        "Purchase",
        purchase.purchaseOrderNumber || purchase._id || "",
        formatDate(getDateValue(purchase)),
        purchase.supplier?.name ||
          purchase.supplier?.companyName ||
          "Supplier",
        Number(purchase.grandTotal || 0),
        purchase.purchaseStatus || "",
      ]);
    });

    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `SISM-Reports-${startDate}-to-${endDate}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen bg-[#f6f8fc]">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        onLogout={logout}
        user={user}
      />

      {mobileMenu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-slate-950/40"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          />

          <div className="absolute inset-y-0 left-0 w-[280px]">
            <Sidebar
              collapsed={false}
              setCollapsed={() => {}}
              onLogout={logout}
              user={user}
            />
          </div>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <Topbar
          user={user}
          onMenuClick={() => setMobileMenu(true)}
        />

        <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
          {/* PAGE HEADER */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-blue-600">
                BUSINESS ANALYTICS
              </p>

              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Reports & Analytics
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Track sales, purchases and inventory performance.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={fetchReports}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm hover:border-blue-300 hover:text-blue-600 disabled:opacity-60"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <button
                onClick={exportCSV}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
              >
                <Download size={16} />
                Export CSV
              </button>
            </div>
          </section>

          {/* DATE FILTER */}
          <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-end">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <CalendarDays size={19} className="text-blue-600" />
              Report period
            </div>

            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-500">
                  Start date
                </label>
                <input
                  type="date"
                  value={startDate}
                  max={endDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-500">
                  End date
                </label>
                <input
                  type="date"
                  value={endDate}
                  min={startDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <p className="text-xs text-slate-400">
              {filteredSales.length} sales · {filteredPurchases.length} purchases
            </p>
          </section>

          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {/* SUMMARY CARDS */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Revenue"
              value={loading ? "—" : formatCurrency(totalRevenue)}
              subtitle="Sales in selected period"
              icon={IndianRupee}
              color="bg-emerald-50 text-emerald-600"
            />

            <StatCard
              title="Total Sales"
              value={loading ? "—" : formatNumber(totalTransactions)}
              subtitle="Recorded transactions"
              icon={ShoppingCart}
              color="bg-blue-50 text-blue-600"
            />

            <StatCard
              title="Purchase Amount"
              value={loading ? "—" : formatCurrency(totalPurchaseAmount)}
              subtitle="Purchases in selected period"
              icon={FileSpreadsheet}
              color="bg-violet-50 text-violet-600"
            />

            <StatCard
              title="Average Sale"
              value={loading ? "—" : formatCurrency(averageSale)}
              subtitle="Average transaction value"
              icon={TrendingUp}
              color="bg-amber-50 text-amber-600"
            />
          </section>

          {/* SALES CHART */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div>
                <h2 className="font-bold text-slate-900">
                  Revenue Trend
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Sales revenue over the selected period
                </p>
              </div>

              <div className="mt-6 h-[290px]">
                {salesChartData.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesChartData}>
                      <defs>
                        <linearGradient
                          id="reportRevenueGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop offset="0%" stopColor="#2563eb" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        stroke="#eef2f7"
                        strokeDasharray="4 4"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="date"
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <YAxis
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(value) => `₹${value}`}
                      />

                      <Tooltip
                        formatter={(value) => [
                          formatCurrency(value),
                          "Revenue",
                        ]}
                        contentStyle={{
                          borderRadius: 12,
                          border: "1px solid #e2e8f0",
                          fontSize: 12,
                        }}
                      />

                      <Area
                        type="monotone"
                        dataKey="revenue"
                        name="Revenue"
                        stroke="#2563eb"
                        strokeWidth={3}
                        fill="url(#reportRevenueGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart message="No sales data for this period" />
                )}
              </div>
            </div>

            {/* PURCHASE CHART */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div>
                <h2 className="font-bold text-slate-900">
                  Purchase Analysis
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Purchase spending over the selected period
                </p>
              </div>

              <div className="mt-6 h-[290px]">
                {purchaseChartData.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={purchaseChartData}>
                      <CartesianGrid
                        stroke="#eef2f7"
                        strokeDasharray="4 4"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="date"
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />

                      <YAxis
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(value) => `₹${value}`}
                      />

                      <Tooltip
                        formatter={(value) => [
                          formatCurrency(value),
                          "Purchases",
                        ]}
                        contentStyle={{
                          borderRadius: 12,
                          border: "1px solid #e2e8f0",
                          fontSize: 12,
                        }}
                      />

                      <Bar
                        dataKey="purchases"
                        name="Purchase Amount"
                        fill="#8b5cf6"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart message="No purchase data for this period" />
                )}
              </div>
            </div>
          </section>

          {/* PAYMENT + INVENTORY */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-bold text-slate-900">
                Payment Methods
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Sales grouped by payment method
              </p>

              <div className="mt-5 h-[250px]">
                {paymentChartData.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={paymentChartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={85}
                        innerRadius={48}
                        paddingAngle={3}
                      >
                        {paymentChartData.map((item, index) => (
                          <Cell
                            key={item.name}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>

                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart message="No payment data available" />
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
              <h2 className="font-bold text-slate-900">
                Inventory Overview
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Current inventory health and valuation
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-blue-50 p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-blue-700">
                      Inventory Value
                    </p>
                    <Boxes size={20} className="text-blue-600" />
                  </div>
                  <p className="mt-3 text-2xl font-bold text-blue-900">
                    {loading ? "—" : formatCurrency(inventoryValue)}
                  </p>
                  <p className="mt-1 text-xs text-blue-600">
                    Based on available batch quantity × purchase price
                  </p>
                </div>

                <div className="rounded-xl bg-amber-50 p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-amber-700">
                      Low Stock Products
                    </p>
                    <AlertTriangle size={20} className="text-amber-600" />
                  </div>
                  <p className="mt-3 text-2xl font-bold text-amber-900">
                    {loading ? "—" : formatNumber(lowStockCount)}
                  </p>
                  <p className="mt-1 text-xs text-amber-600">
                    Products requiring replenishment
                  </p>
                </div>

                <div className="rounded-xl bg-red-50 p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-red-700">
                      Expired Batches
                    </p>
                    <AlertTriangle size={20} className="text-red-600" />
                  </div>
                  <p className="mt-3 text-2xl font-bold text-red-900">
                    {loading ? "—" : formatNumber(expiredCount)}
                  </p>
                  <p className="mt-1 text-xs text-red-600">
                    Batches requiring attention
                  </p>
                </div>

                <div className="rounded-xl bg-emerald-50 p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-emerald-700">
                      Expiring Soon
                    </p>
                    <CalendarDays size={20} className="text-emerald-600" />
                  </div>
                  <p className="mt-3 text-2xl font-bold text-emerald-900">
                    {loading ? "—" : formatNumber(expiringCount)}
                  </p>
                  <p className="mt-1 text-xs text-emerald-600">
                    Batches nearing expiry
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* RECENT SALES TABLE */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:px-6">
              <div>
                <h2 className="font-bold text-slate-900">
                  Sales Report
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Transactions within the selected period
                </p>
              </div>
              <ShoppingCart size={20} className="text-blue-500" />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Invoice</th>
                    <th className="px-6 py-4 font-semibold">Customer</th>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Payment</th>
                    <th className="px-6 py-4 font-semibold">Amount</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredSales.slice(0, 10).map((sale, index) => (
                    <tr
                      key={sale._id || index}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {sale.invoiceNumber || "—"}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {sale.customer?.name || "Walk-in customer"}
                      </td>

                      <td className="px-6 py-4 text-slate-500">
                        {formatDate(getDateValue(sale))}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {sale.paymentMethod || "—"}
                      </td>

                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {formatCurrency(sale.grandTotal)}
                      </td>

                      <td className="px-6 py-4">
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          {sale.saleStatus || sale.paymentStatus || "Recorded"}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {!loading && filteredSales.length === 0 && (
                    <tr>
                      <td
                        colSpan="6"
                        className="px-6 py-10 text-center text-sm text-slate-400"
                      >
                        No sales found for this period.
                      </td>
                    </tr>
                  )}

                  {loading && (
                    <tr>
                      <td
                        colSpan="6"
                        className="px-6 py-10 text-center text-sm text-slate-400"
                      >
                        Loading sales report...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* PURCHASE TABLE */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:px-6">
              <div>
                <h2 className="font-bold text-slate-900">
                  Purchase Report
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Supplier purchases within the selected period
                </p>
              </div>
              <Package size={20} className="text-violet-500" />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Purchase Order</th>
                    <th className="px-6 py-4 font-semibold">Supplier</th>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Amount</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredPurchases.slice(0, 10).map((purchase, index) => (
                    <tr
                      key={purchase._id || index}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {purchase.purchaseOrderNumber || "—"}
                      </td>

                      <td className="px-6 py-4 text-slate-600">
                        {purchase.supplier?.name ||
                          purchase.supplier?.companyName ||
                          "—"}
                      </td>

                      <td className="px-6 py-4 text-slate-500">
                        {formatDate(getDateValue(purchase))}
                      </td>

                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {formatCurrency(purchase.grandTotal)}
                      </td>

                      <td className="px-6 py-4">
                        <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                          {purchase.purchaseStatus || "Recorded"}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {!loading && filteredPurchases.length === 0 && (
                    <tr>
                      <td
                        colSpan="5"
                        className="px-6 py-10 text-center text-sm text-slate-400"
                      >
                        No purchases found for this period.
                      </td>
                    </tr>
                  )}

                  {loading && (
                    <tr>
                      <td
                        colSpan="5"
                        className="px-6 py-10 text-center text-sm text-slate-400"
                      >
                        Loading purchase report...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <footer className="pb-3 text-center text-xs text-slate-400">
            © 2026 SISM · Smart Inventory & Expiry Management System
          </footer>
        </main>
      </div>
    </div>
  );
}
