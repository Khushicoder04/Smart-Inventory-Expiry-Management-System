
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Tags,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  FolderTree,
  Package,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAuth } from "../context/AuthContext";

const emptyForm = {
  name: "",
  description: "",
  parentCategory: "",
  color: "#2563eb",
};

const colors = [
  "#2563eb",
  "#7c3aed",
  "#059669",
  "#ea580c",
  "#db2777",
  "#0891b2",
  "#ca8a04",
  "#64748b",
];

function getList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.categories)) return data.categories;
  if (Array.isArray(data?.data?.categories)) return data.data.categories;
  return [];
}

export default function Categories() {
  const { user, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchCategories = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/categories");
      setCategories(getList(response.data));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load categories. Please check the backend."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const parentCategories = categories.filter(
    (category) => !category.parentCategory
  );

  const filteredCategories = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return categories;

    return categories.filter(
      (category) =>
        category.name?.toLowerCase().includes(term) ||
        category.description?.toLowerCase().includes(term)
    );
  }, [categories, search]);

  const totalSubcategories = categories.filter(
    (category) => category.parentCategory
  ).length;

  const canManage = ["Admin", "Manager"].includes(user?.role);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setNotice("");
    setModalOpen(true);
  };

  const openEdit = (category) => {
    setEditingId(category._id);

    setForm({
      name: category.name || "",
      description: category.description || "",
      parentCategory:
        typeof category.parentCategory === "object"
          ? category.parentCategory?._id || ""
          : category.parentCategory || "",
      color: category.color || "#2563eb",
    });

    setError("");
    setNotice("");
    setModalOpen(true);
  };

  const handleChange = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      setError("Category name is required.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      parentCategory: form.parentCategory || null,
      color: form.color,
    };

    try {
      if (editingId) {
        await api.put(`/categories/${editingId}`, payload);
      } else {
        await api.post("/categories", payload);
      }

      setModalOpen(false);
      setForm(emptyForm);
      setEditingId(null);

      setNotice(
        editingId
          ? "Category updated successfully."
          : "Category created successfully."
      );

      await fetchCategories();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save category. Check your permissions and form details."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category) => {
    const confirmed = window.confirm(
      `Delete "${category.name}"? Categories with products or subcategories may not be deleted.`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      await api.delete(`/categories/${category._id}`);
      setNotice("Category deleted successfully.");
      await fetchCategories();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete this category. It may contain products or subcategories."
      );
    }
  };

  const getParentName = (category) => {
    if (!category.parentCategory) return "Main category";

    if (typeof category.parentCategory === "object") {
      return category.parentCategory.name || "Subcategory";
    }

    return (
      categories.find(
        (item) => item._id === category.parentCategory
      )?.name || "Subcategory"
    );
  };

  const getSubcategories = (parentId) =>
    categories.filter((item) => {
      const id =
        typeof item.parentCategory === "object"
          ? item.parentCategory?._id
          : item.parentCategory;

      return id === parentId;
    });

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
                INVENTORY ORGANIZATION
              </p>

              <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
                Categories
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Organize products into categories and subcategories.
              </p>
            </div>

            {canManage && (
              <button
                onClick={openAdd}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                <Plus size={18} />
                Add Category
              </button>
            )}
          </section>

          {/* Alerts */}
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              {notice}
            </div>
          )}

          {!canManage && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Your account has {user?.role || "Staff"} access. You can view
              categories, but only Admin and Manager accounts can create,
              edit or delete them.
            </div>
          )}

          {/* Summary cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              {
                title: "Total Categories",
                value: categories.length,
                icon: Tags,
                color: "bg-blue-50 text-blue-600",
              },
              {
                title: "Main Categories",
                value: parentCategories.length,
                icon: FolderTree,
                color: "bg-violet-50 text-violet-600",
              },
              {
                title: "Subcategories",
                value: totalSubcategories,
                icon: Package,
                color: "bg-emerald-50 text-emerald-600",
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

                <p className="mt-3 text-3xl font-bold text-slate-900">
                  {loading ? "—" : item.value}
                </p>
              </div>
            ))}
          </section>

          {/* Category directory */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:px-6">
              <div>
                <h2 className="font-bold text-slate-900">
                  Category Directory
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Browse and organize your product categories.
                </p>
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1 sm:w-64">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search categories..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-400"
                  />
                </div>

                <button
                  onClick={fetchCategories}
                  className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"
                  title="Refresh"
                >
                  <RefreshCw size={17} />
                </button>
              </div>
            </div>

            {loading ? (
              <div className="p-16 text-center text-sm text-slate-400">
                Loading categories...
              </div>
            ) : filteredCategories.length === 0 ? (
              <div className="p-16 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <Tags size={28} />
                </div>

                <h3 className="mt-4 font-bold text-slate-800">
                  No categories found
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  Create your first category to organize products.
                </p>

                {canManage && (
                  <button
                    onClick={openAdd}
                    className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Create Category
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredCategories.map((category) => {
                  const children = getSubcategories(category._id);

                  return (
                    <div
                      key={category._id}
                      className="rounded-2xl border border-slate-200 p-5 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                    >
                      <div className="flex items-start justify-between">
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: `${category.color || "#2563eb"}18`,
                            color: category.color || "#2563eb",
                          }}
                        >
                          <Tags size={23} />
                        </div>

                        {canManage && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => openEdit(category)}
                              title="Edit category"
                              className="rounded-lg p-2 text-slate-400 hover:bg-amber-50 hover:text-amber-600"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              onClick={() => handleDelete(category)}
                              title="Delete category"
                              className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
                      </div>

                      <h3 className="mt-4 text-lg font-bold text-slate-900">
                        {category.name}
                      </h3>

                      <p className="mt-1 min-h-10 text-sm leading-5 text-slate-500">
                        {category.description || "No description provided."}
                      </p>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                        <span className="flex items-center gap-1.5 text-xs text-slate-400">
                          <FolderTree size={14} />
                          {getParentName(category)}
                        </span>

                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                          {children.length} subcategories
                        </span>
                      </div>

                      {children.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {children.map((child) => (
                            <div
                              key={child._id}
                              className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600"
                            >
                              <ChevronRight size={14} />
                              {child.name}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>

      {/* Add/Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingId ? "Edit Category" : "Create Category"}
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Add a category to organize your inventory.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              <label className="block">
                <span className="mb-2 block text-xs font-semibold text-slate-600">
                  Category Name *
                </span>

                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  maxLength={80}
                  placeholder="e.g. Grocery"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-xs font-semibold text-slate-600">
                  Description
                </span>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                  maxLength={300}
                  placeholder="Describe this category..."
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-xs font-semibold text-slate-600">
                  Parent Category
                </span>

                <select
                  name="parentCategory"
                  value={form.parentCategory}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400"
                >
                  <option value="">None — Main Category</option>

                  {parentCategories
                    .filter((category) => category._id !== editingId)
                    .map((category) => (
                      <option key={category._id} value={category._id}>
                        {category.name}
                      </option>
                    ))}
                </select>

                <span className="mt-1 block text-xs text-slate-400">
                  Choose a parent to create a subcategory.
                </span>
              </label>

              <div>
                <span className="mb-3 block text-xs font-semibold text-slate-600">
                  Category Color
                </span>

                <div className="flex flex-wrap gap-3">
                  {colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() =>
                        setForm((previous) => ({ ...previous, color }))
                      }
                      className={`h-8 w-8 rounded-full transition ${
                        form.color === color
                          ? "ring-2 ring-offset-2 ring-slate-500"
                          : ""
                      }`}
                      style={{ backgroundColor: color }}
                      aria-label={`Select ${color}`}
                    />
                  ))}
                </div>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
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
                    ? "Update Category"
                    : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
