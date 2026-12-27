
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users as UsersIcon,
  UserPlus,
  Search,
  RefreshCw,
  Edit3,
  Trash2,
  ShieldCheck,
  UserRound,
  BriefcaseBusiness,
  X,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Mail,
  Phone,
  CalendarDays,
} from "lucide-react";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAuth } from "../context/AuthContext";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "Staff",
};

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

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.message ||
  "Something went wrong. Please try again.";

function RoleBadge({ role }) {
  const styles = {
    Admin: "bg-violet-50 text-violet-700",
    Manager: "bg-blue-50 text-blue-700",
    Staff: "bg-slate-100 text-slate-700",
  };

  const Icon =
    role === "Admin"
      ? ShieldCheck
      : role === "Manager"
        ? BriefcaseBusiness
        : UserRound;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        styles[role] || styles.Staff
      }`}
    >
      <Icon size={13} />
      {role || "Staff"}
    </span>
  );
}

function StatusBadge({ active }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
      <CheckCircle2 size={13} />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
      <XCircle size={13} />
      Inactive
    </span>
  );
}

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-3xl font-bold text-slate-900">
            {value}
          </h3>
        </div>

        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function UserModal({
  open,
  onClose,
  onSubmit,
  editingUser,
  saving,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;

    setForm(
      editingUser
        ? {
            name: editingUser.name || "",
            email: editingUser.email || "",
            phone: editingUser.phone || "",
            password: "",
            role: editingUser.role || "Staff",
          }
        : EMPTY_FORM
    );

    setFormError("");
    setShowPassword(false);
  }, [open, editingUser]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!form.name.trim() || !form.email.trim()) {
      setFormError("Name and email are required.");
      return;
    }

    if (!editingUser && form.password.length < 8) {
      setFormError("Password must contain at least 8 characters.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      role: form.role,
    };

    if (!editingUser) {
      payload.password = form.password;
    }

    const result = await onSubmit(payload);

    if (!result.success) {
      setFormError(result.message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {editingUser ? "Edit User" : "Add New User"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {editingUser
                ? "Update user information and permissions."
                : "Create a new account for your team."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Full Name *
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              minLength={2}
              maxLength={60}
              placeholder="Enter full name"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Email Address *
            </label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              placeholder="name@example.com"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Phone Number
            </label>
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="Enter phone number"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {!editingUser && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Password *
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  minLength={8}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-12 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              User Role *
            </label>

            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="Staff">Staff</option>
              <option value="Manager">Manager</option>
              <option value="Admin">Admin</option>
            </select>
          </div>

          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {formError}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingUser
                  ? "Save Changes"
                  : "Create User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Users() {
  const { user, logout } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const currentUserId = String(user?._id || user?.id || "");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/users");

      const data = response.data?.data || response.data;

      setUsers(Array.isArray(data?.users) ? data.users : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = useMemo(() => {
    return users.filter((item) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        item.name?.toLowerCase().includes(query) ||
        item.email?.toLowerCase().includes(query) ||
        item.phone?.toLowerCase().includes(query);

      const matchesRole =
        roleFilter === "All" || item.role === roleFilter;

      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && item.isActive) ||
        (statusFilter === "Inactive" && !item.isActive);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const stats = useMemo(
    () => ({
      total: users.length,
      active: users.filter((item) => item.isActive).length,
      admins: users.filter(
        (item) => item.role === "Admin" && item.isActive
      ).length,
      staff: users.filter(
        (item) => item.role === "Staff" && item.isActive
      ).length,
    }),
    [users]
  );

  const openCreateModal = () => {
    setEditingUser(null);
    setModalOpen(true);
    setSuccess("");
  };

  const openEditModal = (item) => {
    setEditingUser(item);
    setModalOpen(true);
    setSuccess("");
  };

  const closeModal = () => {
    if (!saving) {
      setModalOpen(false);
      setEditingUser(null);
    }
  };

  const handleSaveUser = async (payload) => {
    setSaving(true);

    try {
      if (editingUser) {
        await api.put(`/users/${editingUser._id}`, payload);
        setSuccess("User updated successfully.");
      } else {
        await api.post("/users", payload);
        setSuccess("New user created successfully.");
      }

      setModalOpen(false);
      setEditingUser(null);
      await fetchUsers();

      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: getErrorMessage(err),
      };
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item) => {
    if (String(item._id) === currentUserId) {
      setError("You cannot deactivate your own account.");
      return;
    }

    const nextStatus = !item.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${item.name}'s account?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.put(`/users/${item._id}`, {
        isActive: nextStatus,
      });

      setSuccess(
        `${item.name}'s account has been ${
          nextStatus ? "activated" : "deactivated"
        }.`
      );

      await fetchUsers();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDeleteUser = async (item) => {
    if (String(item._id) === currentUserId) {
      setError("You cannot delete your own account.");
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete ${item.name} (${item.email})? This action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/users/${item._id}`);

      setSuccess(`${item.name} was deleted successfully.`);
      await fetchUsers();
    } catch (err) {
      setError(getErrorMessage(err));
    }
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
          {/* HEADER */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-blue-600">
                TEAM ADMINISTRATION
              </p>

              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                User Management
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Manage team members, account access and user permissions.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={fetchUsers}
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
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
              >
                <UserPlus size={17} />
                Add User
              </button>
            </div>
          </section>

          {/* ALERTS */}
          {error && (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <div className="flex items-center gap-2">
                <AlertTriangle size={18} className="shrink-0" />
                {error}
              </div>

              <button
                onClick={() => setError("")}
                className="shrink-0 font-semibold"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {success && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={18} />
                {success}
              </div>

              <button
                onClick={() => setSuccess("")}
                className="font-semibold"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* STAT CARDS */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Users"
              value={loading ? "—" : stats.total}
              icon={UsersIcon}
              color="bg-blue-50 text-blue-600"
            />

            <StatCard
              title="Active Users"
              value={loading ? "—" : stats.active}
              icon={CheckCircle2}
              color="bg-emerald-50 text-emerald-600"
            />

            <StatCard
              title="Active Admins"
              value={loading ? "—" : stats.admins}
              icon={ShieldCheck}
              color="bg-violet-50 text-violet-600"
            />

            <StatCard
              title="Active Staff"
              value={loading ? "—" : stats.staff}
              icon={BriefcaseBusiness}
              color="bg-amber-50 text-amber-600"
            />
          </section>

          {/* SEARCH AND FILTERS */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_200px_200px]">
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, email or phone..."
                  className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
              >
                <option value="All">All Roles</option>
                <option value="Admin">Admin</option>
                <option value="Manager">Manager</option>
                <option value="Staff">Staff</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="mt-3 text-xs text-slate-400">
              Showing {filteredUsers.length} of {users.length} users
            </div>
          </section>

          {/* USER TABLE */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:px-6">
              <div>
                <h2 className="font-bold text-slate-900">
                  All Users
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Manage registered SISM accounts
                </p>
              </div>

              <UsersIcon size={21} className="text-blue-500" />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-6 py-4 font-semibold">User</th>
                    <th className="px-6 py-4 font-semibold">Contact</th>
                    <th className="px-6 py-4 font-semibold">Role</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                    <th className="px-6 py-4 font-semibold">Joined</th>
                    <th className="px-6 py-4 text-right font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((item) => {
                    const isCurrentUser =
                      String(item._id) === currentUserId;

                    return (
                      <tr
                        key={item._id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 font-bold text-blue-700">
                              {item.name?.charAt(0)?.toUpperCase() || "U"}
                            </div>

                            <div>
                              <p className="font-semibold text-slate-800">
                                {item.name || "Unnamed User"}
                                {isCurrentUser && (
                                  <span className="ml-2 text-xs font-medium text-blue-600">
                                    You
                                  </span>
                                )}
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                ID: {item._id?.slice(-8)}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="space-y-1.5">
                            <p className="flex items-center gap-2 text-slate-600">
                              <Mail size={14} className="text-slate-400" />
                              {item.email}
                            </p>

                            <p className="flex items-center gap-2 text-xs text-slate-400">
                              <Phone size={13} />
                              {item.phone || "No phone"}
                            </p>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <RoleBadge role={item.role} />
                        </td>

                        <td className="px-6 py-4">
                          <StatusBadge active={item.isActive} />
                        </td>

                        <td className="px-6 py-4">
                          <span className="flex items-center gap-2 text-slate-500">
                            <CalendarDays size={14} />
                            {formatDate(item.createdAt)}
                          </span>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEditModal(item)}
                              title="Edit user"
                              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                            >
                              <Edit3 size={16} />
                            </button>

                            <button
                              onClick={() => handleToggleStatus(item)}
                              disabled={isCurrentUser}
                              title={
                                isCurrentUser
                                  ? "You cannot deactivate yourself"
                                  : item.isActive
                                    ? "Deactivate user"
                                    : "Activate user"
                              }
                              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-600 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              {item.isActive ? (
                                <XCircle size={16} />
                              ) : (
                                <CheckCircle2 size={16} />
                              )}
                            </button>

                            <button
                              onClick={() => handleDeleteUser(item)}
                              disabled={isCurrentUser}
                              title={
                                isCurrentUser
                                  ? "You cannot delete yourself"
                                  : "Delete user"
                              }
                              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {!loading && filteredUsers.length === 0 && (
                    <tr>
                      <td
                        colSpan="6"
                        className="px-6 py-16 text-center"
                      >
                        <UsersIcon
                          size={35}
                          className="mx-auto text-slate-300"
                        />

                        <p className="mt-3 font-semibold text-slate-600">
                          No users found
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Try changing your search or filters.
                        </p>
                      </td>
                    </tr>
                  )}

                  {loading && (
                    <tr>
                      <td
                        colSpan="6"
                        className="px-6 py-16 text-center text-slate-400"
                      >
                        Loading users...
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

      <UserModal
        open={modalOpen}
        onClose={closeModal}
        onSubmit={handleSaveUser}
        editingUser={editingUser}
        saving={saving}
      />
    </div>
  );
}
