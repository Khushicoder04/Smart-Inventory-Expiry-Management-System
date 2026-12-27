
import { useEffect, useState } from "react";
import {
  Package,
  Boxes,
  AlertTriangle,
  CalendarClock,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  RefreshCw,
  ShoppingCart,
  Activity,
  Clock3,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import api from "../services/api";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAuth } from "../context/AuthContext";

const initialStats = {
  totalProducts: 0,
  totalStock: 0,
  lowStockProducts: 0,
  outOfStockProducts: 0,
  expiredBatchCount: 0,
  expiringBatchCount: 0,
  totalRevenue: 0,
  totalSales: 0,
  recentSales: [],
  recentMovements: [],
  salesSummary: [],
  expiredBatches: [],
  expiringBatches: [],
};

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN");

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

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

function StatCard({ title, value, subtitle, icon: Icon, color, trend }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {value}
          </h3>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
          <Icon size={21} />
        </div>
      </div>
      {trend && (
        <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-slate-500">
          <TrendingUp size={14} className="text-emerald-500" />
          {trend}
        </div>
      )}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex min-h-36 flex-col items-center justify-center text-center">
      <CheckCircle2 size={28} className="text-emerald-500" />
      <p className="mt-3 text-sm font-medium text-slate-600">{message}</p>
    </div>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(initialStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const fetchStats = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/dashboard/stats");
      const data =
        response.data?.data ||
        response.data?.stats ||
        response.data;

      setStats({
        ...initialStats,
        ...(data || {}),
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load dashboard data. Check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const salesData = (stats.salesSummary || []).map((item) => ({
    ...item,
    date: item.date
      ? new Date(item.date).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
        })
      : "—",
    revenue: Number(item.revenue ?? item.totalRevenue ?? item.total ?? 0),
  }));

  const movementItems = stats.recentMovements || [];
  const recentSales = stats.recentSales || [];
  const expiryItems = stats.expiringBatches || [];
  const expiredItems = stats.expiredBatches || [];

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
        <Topbar user={user} onMenuClick={() => setMobileMenu(true)} />

        <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
          {/* PAGE INTRO */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-blue-600">
                BUSINESS OVERVIEW
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Good to see you, {user?.name?.split(" ")[0] || "there"}!
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Here's what's happening with your inventory today.
              </p>
            </div>

            <button
              onClick={fetchStats}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-blue-300 hover:text-blue-600 disabled:opacity-60 sm:self-auto"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh data
            </button>
          </section>

          {error && (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle size={18} className="shrink-0" />
                {error}
              </div>
              <button
                onClick={fetchStats}
                className="font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* STAT CARDS */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Products"
              value={loading ? "—" : formatNumber(stats.totalProducts)}
              subtitle="Active products in catalogue"
              icon={Package}
              color="bg-blue-50 text-blue-600"
            />
            <StatCard
              title="Total Stock"
              value={loading ? "—" : formatNumber(stats.totalStock)}
              subtitle="Units currently recorded"
              icon={Boxes}
              color="bg-violet-50 text-violet-600"
            />
            <StatCard
              title="Low Stock Products"
              value={loading ? "—" : formatNumber(stats.lowStockProducts)}
              subtitle="Products needing replenishment"
              icon={AlertTriangle}
              color="bg-amber-50 text-amber-600"
            />
            <StatCard
              title="Expired Batches"
              value={loading ? "—" : formatNumber(stats.expiredBatchCount)}
              subtitle="Batches requiring attention"
              icon={CalendarClock}
              color="bg-red-50 text-red-600"
            />
          </section>

          {/* SECONDARY METRICS */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">Total Revenue</p>
                <TrendingUp size={19} className="text-emerald-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {loading ? "—" : formatCurrency(stats.totalRevenue)}
              </p>
              <p className="mt-1 text-xs text-slate-400">Recorded sales revenue</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">Total Sales</p>
                <ShoppingCart size={19} className="text-blue-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {loading ? "—" : formatNumber(stats.totalSales)}
              </p>
              <p className="mt-1 text-xs text-slate-400">Recorded transactions</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">Expiring Soon</p>
                <Clock3 size={19} className="text-amber-500" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {loading ? "—" : formatNumber(stats.expiringBatchCount)}
              </p>
              <p className="mt-1 text-xs text-slate-400">Batches expiring within 30 days</p>
            </div>
          </section>

          {/* CHART + ALERTS */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-slate-900">Sales Overview</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Daily sales performance for the last 7 days
                  </p>
                </div>
                <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600">
                  Last 7 days
                </span>
              </div>

              <div className="mt-6 h-[260px] w-full">
                {salesData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesData}>
                      <defs>
                        <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#eef2f7" strokeDasharray="4 4" vertical={false} />
                      <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(value) => `₹${value}`} />
                      <Tooltip
                        formatter={(value) => [formatCurrency(value), "Sales"]}
                        contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#2563eb"
                        strokeWidth={3}
                        fill="url(#salesGradient)"
                        activeDot={{ r: 5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState message={loading ? "Loading sales data..." : "No sales activity available yet"} />
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-slate-900">Stock Health</h2>
                  <p className="mt-1 text-xs text-slate-400">Inventory status snapshot</p>
                </div>
                <Activity size={19} className="text-blue-500" />
              </div>

              <div className="mt-7 space-y-6">
                {[
                  {
                    label: "Healthy stock",
                    value: Math.max(
                      0,
                      Number(stats.totalProducts || 0) -
                        Number(stats.lowStockProducts || 0) -
                        Number(stats.outOfStockProducts || 0)
                    ),
                    color: "bg-emerald-500",
                  },
                  {
                    label: "Low stock",
                    value: stats.lowStockProducts,
                    color: "bg-amber-500",
                  },
                  {
                    label: "Out of stock",
                    value: stats.outOfStockProducts,
                    color: "bg-red-500",
                  },
                ].map((item) => {
                  const total = Math.max(Number(stats.totalProducts || 0), 1);
                  const percentage = Math.min(
                    100,
                    (Number(item.value || 0) / total) * 100
                  );

                  return (
                    <div key={item.label}>
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="text-slate-500">{item.label}</span>
                        <span className="font-bold text-slate-800">
                          {loading ? "—" : formatNumber(item.value)}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 rounded-xl bg-blue-50 p-4">
                <p className="text-sm font-semibold text-blue-800">
                  Inventory insight
                </p>
                <p className="mt-1 text-xs leading-5 text-blue-700">
                  Keep an eye on low-stock products and replenish them before they run out.
                </p>
              </div>
            </div>
          </section>

          {/* EXPIRY + RECENT ACTIVITY */}
          <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-slate-900">Expiry Watch</h2>
                  <p className="mt-1 text-xs text-slate-400">Products that need attention</p>
                </div>
                <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
                  <CalendarClock size={19} />
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {expiredItems.slice(0, 3).map((batch, index) => (
                  <div key={batch._id || index} className="flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50/60 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {batch.product?.name || "Product"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Batch: {batch.batchNumber || "—"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="text-xs font-semibold text-red-600">Expired</span>
                      <p className="mt-1 text-xs text-slate-500">{formatDate(batch.expiryDate)}</p>
                    </div>
                  </div>
                ))}

                {expiryItems.slice(0, 4).map((batch, index) => (
                  <div key={batch._id || `soon-${index}`} className="flex items-center justify-between gap-3 rounded-xl border border-amber-100 bg-amber-50/60 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {batch.product?.name || "Product"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Batch: {batch.batchNumber || "—"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="text-xs font-semibold text-amber-700">Expiring soon</span>
                      <p className="mt-1 text-xs text-slate-500">{formatDate(batch.expiryDate)}</p>
                    </div>
                  </div>
                ))}

                {!loading && expiredItems.length === 0 && expiryItems.length === 0 && (
                  <EmptyState message="No expiry alerts right now" />
                )}

                {loading && <EmptyState message="Checking expiry records..." />}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-slate-900">Recent Stock Activity</h2>
                  <p className="mt-1 text-xs text-slate-400">Latest inventory movements</p>
                </div>
                <Activity size={19} className="text-blue-500" />
              </div>

              <div className="mt-5 space-y-1">
                {movementItems.slice(0, 6).map((movement, index) => {
                  const isIncoming = movement.direction === "IN";

                  return (
                    <div key={movement._id || index} className="flex items-center gap-3 border-b border-slate-100 py-3 last:border-0">
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isIncoming ? "bg-emerald-50 text-emerald-600" : "bg-orange-50 text-orange-600"
                      }`}>
                        {isIncoming ? <TrendingUp size={17} /> : <TrendingDown size={17} />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {movement.product?.name || movement.movementType || "Stock movement"}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {movement.movementType || "Movement"} · {formatDate(movement.movementDate)}
                        </p>
                      </div>
                      <span className={`shrink-0 text-sm font-bold ${
                        isIncoming ? "text-emerald-600" : "text-orange-600"
                      }`}>
                        {isIncoming ? "+" : "-"}{formatNumber(movement.quantity)}
                      </span>
                    </div>
                  );
                })}

                {!loading && movementItems.length === 0 && (
                  <EmptyState message="No stock movements recorded yet" />
                )}

                {loading && <EmptyState message="Loading activity..." />}
              </div>
            </div>
          </section>

          {/* RECENT SALES */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:px-6">
              <div>
                <h2 className="font-bold text-slate-900">Recent Sales</h2>
                <p className="mt-1 text-xs text-slate-400">Latest sales transactions</p>
              </div>
              <ShoppingCart size={20} className="text-blue-500" />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Invoice</th>
                    <th className="px-6 py-4 font-semibold">Customer</th>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Amount</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentSales.map((sale, index) => (
                    <tr key={sale._id || index} className="transition hover:bg-slate-50">
                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {sale.invoiceNumber || "—"}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {sale.customer?.name || "Walk-in customer"}
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {formatDate(sale.saleDate)}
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

                  {!loading && recentSales.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-6 py-10 text-center text-sm text-slate-400">
                        No sales recorded yet.
                      </td>
                    </tr>
                  )}

                  {loading && (
                    <tr>
                      <td colSpan="5" className="px-6 py-10 text-center text-sm text-slate-400">
                        Loading sales...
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
