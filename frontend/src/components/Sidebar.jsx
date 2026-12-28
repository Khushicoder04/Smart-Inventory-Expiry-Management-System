
import { NavLink, useNavigate } from "react-router-dom";
import {
  Boxes,
  LayoutDashboard,
  Package,
  Tags,
  Truck,
  ShoppingCart,
  Receipt,
  Clock3,
  BarChart3,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Warehouse,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const mainLinks = [
  { label: "Overview", path: "/dashboard", icon: LayoutDashboard },
  { label: "Products", path: "/products", icon: Package },
  { label: "Categories", path: "/categories", icon: Tags },
  { label: "Inventory & Batches", path: "/inventory", icon: Warehouse },
  { label: "Suppliers", path: "/suppliers", icon: Truck },
  { label: "Purchases", path: "/purchases", icon: ShoppingCart },
  { label: "Sales", path: "/sales", icon: Receipt },
  { label: "Expiry Alerts", path: "/expiry", icon: Clock3 },
  { label: "Reports", path: "/reports", icon: BarChart3 },
];

export default function Sidebar({
  collapsed = false,
  setCollapsed = () => {},
  user,
}) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const linkClass = ({ isActive }) =>
    `flex items-center rounded-xl py-3 text-sm font-medium transition-all duration-200 ${
      collapsed ? "justify-center px-2" : "gap-3 px-3"
    } ${
      isActive
        ? "bg-blue-50 text-blue-700"
        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
    }`;

  return (
    <aside
      className={`sticky top-0 z-40 flex h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] duration-300 ${
        collapsed ? "w-[80px]" : "w-[260px]"
      }`}
    >
      <div
        className={`relative flex h-[76px] shrink-0 items-center border-b border-slate-100 ${
          collapsed ? "justify-center px-2" : "gap-3 px-5"
        }`}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
          <Boxes size={23} />
        </div>

        {!collapsed && (
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              SISM
            </h1>
            <p className="whitespace-nowrap text-[9px] font-bold uppercase tracking-[2px] text-slate-400">
              Inventory Intelligence
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => setCollapsed((previous) => !previous)}
          className="absolute -right-3 top-[85px] z-50 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-md hover:text-blue-600"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-6">
        {!collapsed && (
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[1.8px] text-slate-400">
            Workspace
          </p>
        )}

        <nav className="space-y-1">
          {mainLinks.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              title={collapsed ? label : undefined}
              className={linkClass}
            >
              <Icon size={19} className="shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>

        {!collapsed && (
          <p className="mb-3 mt-8 px-3 text-[10px] font-bold uppercase tracking-[1.8px] text-slate-400">
            Administration
          </p>
        )}

        <div className="mt-2 space-y-1">
          <NavLink
            to="/users"
            title={collapsed ? "User Management" : undefined}
            className={linkClass}
          >
            <Users size={19} className="shrink-0" />
            {!collapsed && <span>User Management</span>}
          </NavLink>

          <NavLink
            to="/settings"
            title={collapsed ? "Settings" : undefined}
            className={linkClass}
          >
            <Settings size={19} className="shrink-0" />
            {!collapsed && <span>Settings</span>}
          </NavLink>
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-100 p-3">
        <div
          className={`flex items-center rounded-xl bg-slate-50 p-2 ${
            collapsed ? "justify-center" : "gap-3"
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
            {(user?.name || "U").charAt(0).toUpperCase()}
          </div>

          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {user?.name || "User"}
                </p>
                <p className="text-xs text-slate-500">
                  {user?.role || "Staff"}
                </p>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
              >
                <LogOut size={17} />
              </button>
            </>
          )}

          {collapsed && (
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut size={17} />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
