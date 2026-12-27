
import { useCallback, useEffect, useState } from "react";
import {
  Plus, Search, Pencil, Trash2, X, Truck,
  Mail, Phone, Building2, MapPin, RefreshCw
} from "lucide-react";
import api from "../services/api";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAuth } from "../context/AuthContext";

const emptyForm = {
  name: "",
  companyName: "",
  contactPerson: "",
  email: "",
  phone: "",
  address: "",
  GST: "",
  paymentTerms: "Net 30",
  outstandingBalance: 0,
  notes: ""
};

function getSuppliers(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.suppliers)) return data.suppliers;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export default function Suppliers() {
  const { user, logout } = useAuth();
const [collapsed, setCollapsed] = useState(false);

  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const fetchSuppliers = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get("/suppliers", {
        params: { search, limit: 100 }
      });
      setSuppliers(getSuppliers(response.data));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load suppliers.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (supplier) => {
    setEditingId(supplier._id);
    setForm({
      name: supplier.name || "",
      companyName: supplier.companyName || "",
      contactPerson: supplier.contactPerson || "",
      email: supplier.email || "",
      phone: supplier.phone || "",
      address: supplier.address || "",
      GST: supplier.GST || "",
      paymentTerms: supplier.paymentTerms || "Net 30",
      outstandingBalance: supplier.outstandingBalance ?? 0,
      notes: supplier.notes || ""
    });
    setError("");
    setModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Supplier name is required.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...form,
        name: form.name.trim(),
        outstandingBalance: Number(form.outstandingBalance) || 0
      };

      if (editingId) {
        await api.put(`/suppliers/${editingId}`, payload);
      } else {
        await api.post("/suppliers", payload);
      }

      setModalOpen(false);
      setForm(emptyForm);
      setEditingId(null);
      await fetchSuppliers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save supplier.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this supplier?")) {
      return;
    }

    try {
      await api.delete(`/suppliers/${id}`);
      await fetchSuppliers();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to delete supplier.");
    }
  };

  const activeSuppliers = suppliers.filter((s) => s.isActive !== false);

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
                Inventory Management / Suppliers
              </p>
              <h1 className="text-2xl font-bold text-slate-900">
                Supplier Management
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage your vendors and supplier information.
              </p>
            </div>

            <button
              onClick={openAddModal}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <Plus size={18} />
              Add Supplier
            </button>
          </div>

          <div className="mb-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Total Suppliers</p>
                  <h2 className="mt-2 text-3xl font-bold text-slate-900">
                    {suppliers.length}
                  </h2>
                </div>
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <Truck size={23} />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Active Suppliers</p>
                  <h2 className="mt-2 text-3xl font-bold text-emerald-600">
                    {activeSuppliers.length}
                  </h2>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                  <Building2 size={23} />
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
              <div>
                <h2 className="font-semibold text-slate-900">
                  All Suppliers
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Supplier directory and contact details
                </p>
              </div>

              <div className="flex gap-2">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search suppliers..."
                    className="w-60 rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  onClick={fetchSuppliers}
                  className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50"
                  title="Refresh"
                >
                  <RefreshCw size={17} />
                </button>
              </div>
            </div>

            {error && !modalOpen && (
              <p className="m-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            {loading ? (
              <div className="p-12 text-center text-slate-500">
                Loading suppliers...
              </div>
            ) : suppliers.length === 0 ? (
              <div className="p-14 text-center">
                <Truck size={38} className="mx-auto mb-3 text-slate-300" />
                <h3 className="font-semibold text-slate-700">
                  No suppliers found
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Add your first supplier to get started.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Supplier</th>
                      <th className="px-5 py-4">Contact</th>
                      <th className="px-5 py-4">Phone</th>
                      <th className="px-5 py-4">Payment Terms</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {suppliers.map((supplier) => (
                      <tr key={supplier._id} className="hover:bg-slate-50">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                              <Building2 size={19} />
                            </div>
                            <div>
                              <p className="font-semibold text-slate-800">
                                {supplier.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {supplier.companyName || "Individual Supplier"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          <div>{supplier.contactPerson || "—"}</div>
                          <div className="mt-1 text-xs text-slate-400">
                            {supplier.email || "No email"}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {supplier.phone || "—"}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {supplier.paymentTerms || "—"}
                        </td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                            supplier.isActive === false
                              ? "bg-slate-100 text-slate-500"
                              : "bg-emerald-50 text-emerald-700"
                          }`}>
                            {supplier.isActive === false ? "Inactive" : "Active"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => openEditModal(supplier)}
                              className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                              title="Edit supplier"
                            >
                              <Pencil size={17} />
                            </button>
                            <button
                              onClick={() => handleDelete(supplier._id)}
                              className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                              title="Delete supplier"
                            >
                              <Trash2 size={17} />
                            </button>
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit Supplier" : "Add New Supplier"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Enter supplier information below.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Supplier Name *</label>
                  <input name="name" value={form.name} onChange={handleChange} required className="input-field" placeholder="Supplier name" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Company Name</label>
                  <input name="companyName" value={form.companyName} onChange={handleChange} className="input-field" placeholder="Company name" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Contact Person</label>
                  <input name="contactPerson" value={form.contactPerson} onChange={handleChange} className="input-field" placeholder="Contact person" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Phone</label>
                  <input name="phone" value={form.phone} onChange={handleChange} className="input-field" placeholder="Phone number" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Email</label>
                  <input type="email" name="email" value={form.email} onChange={handleChange} className="input-field" placeholder="Email address" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">GST Number</label>
                  <input name="GST" value={form.GST} onChange={handleChange} className="input-field" placeholder="GST number" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Payment Terms</label>
                  <select name="paymentTerms" value={form.paymentTerms} onChange={handleChange} className="input-field">
                    <option>Immediate</option>
                    <option>Net 7</option>
                    <option>Net 15</option>
                    <option>Net 30</option>
                    <option>Net 45</option>
                    <option>Net 60</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Outstanding Balance (₹)</label>
                  <input type="number" min="0" name="outstandingBalance" value={form.outstandingBalance} onChange={handleChange} className="input-field" />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">Address</label>
                <textarea name="address" value={form.address} onChange={handleChange} rows="2" className="input-field" placeholder="Full supplier address" />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">Notes</label>
                <textarea name="notes" value={form.notes} onChange={handleChange} rows="2" className="input-field" placeholder="Additional notes" />
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingId ? "Update Supplier" : "Save Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
