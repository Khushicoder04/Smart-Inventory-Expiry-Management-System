
import { useEffect, useState } from "react";
import {
  User,
  Lock,
  Building2,
  Package,
  Bell,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Settings as SettingsIcon,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { useTheme } from "../context/ThemeContext";
import { Sun, Moon, Monitor } from "lucide-react";

const defaultSettings = {
  business: {
    name: "SISM Inventory",
    email: "",
    phone: "",
    address: "",
    currency: "INR",
  },
  inventory: {
    lowStockThreshold: 10,
    expiryAlertDays: 30,
    enableLowStockAlerts: true,
    enableExpiryAlerts: true,
  },
  notifications: {
    emailNotifications: false,
    stockNotifications: true,
    expiryNotifications: true,
    salesNotifications: true,
    purchaseNotifications: true,
  },
};

function Toggle({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-gray-100 py-4 last:border-0">
      <div>
        <p className="text-sm font-semibold text-gray-800">{label}</p>
        {description && (
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        )}
      </div>

      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? "bg-blue-600" : "bg-gray-300"
        }`}
        aria-label={`Toggle ${label}`}
        aria-pressed={checked}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", placeholder, min }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-gray-700">
        {label}
      </span>
      <input
        type={type}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        min={min}
        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </label>
  );
}

export default function Settings() {
  const { user, updateUser, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeTab, setActiveTab] = useState("profile");
  const { theme, setTheme } = useTheme();

  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });

  const [password, setPassword] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState(false);
  const [settings, setSettings] = useState(defaultSettings);

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  const isAdmin = user?.role === "Admin";

  const notify = (type, text) => {
    setMessage({ type, text });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const response = await api.get("/auth/me");

        if (!active) return;

        const userData = response.data.user || response.data;

        setProfile({
          name: userData.name || "",
          email: userData.email || "",
          phone: userData.phone || "",
        });

        updateUser(userData);
      } catch (error) {
        if (active) {
          notify(
            "error",
            error.response?.data?.message || "Unable to load your profile."
          );
        }
      } finally {
        if (active) setLoadingProfile(false);
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) return;

    let active = true;

    const loadSettings = async () => {
      setLoadingSettings(true);

      try {
        const response = await api.get("/settings");

        if (!active) return;

        const saved = response.data.settings || {};

        setSettings({
          business: {
            ...defaultSettings.business,
            ...saved.business,
          },
          inventory: {
            ...defaultSettings.inventory,
            ...saved.inventory,
          },
          notifications: {
            ...defaultSettings.notifications,
            ...saved.notifications,
          },
        });
      } catch (error) {
        if (active) {
          notify(
            "error",
            error.response?.data?.message ||
              "Unable to load system settings."
          );
        }
      } finally {
        if (active) setLoadingSettings(false);
      }
    };

    loadSettings();

    return () => {
      active = false;
    };
  }, [isAdmin]);

  const updateProfileField = (field, value) => {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const updateSetting = (section, field, value) => {
    setSettings((previous) => ({
      ...previous,
      [section]: {
        ...previous[section],
        [field]: value,
      },
    }));
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setMessage({ type: "", text: "" });

    try {
      const response = await api.put("/auth/profile", profile);
      const updatedUser = response.data.user || response.data;

      updateUser(updatedUser);

      setProfile({
        name: updatedUser.name || "",
        email: updatedUser.email || "",
        phone: updatedUser.phone || "",
      });

      notify("success", "Your profile has been updated successfully.");
    } catch (error) {
      notify(
        "error",
        error.response?.data?.message || "Unable to update your profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();

    if (password.newPassword.length < 8) {
      notify("error", "Your new password must contain at least 8 characters.");
      return;
    }

    if (password.newPassword !== password.confirmPassword) {
      notify("error", "New password and confirmation do not match.");
      return;
    }

    setSavingPassword(true);
    setMessage({ type: "", text: "" });

    try {
      const response = await api.put("/auth/change-password", password);

      setPassword({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      notify(
        "success",
        response.data.message || "Password changed successfully."
      );
    } catch (error) {
      notify(
        "error",
        error.response?.data?.message || "Unable to change your password."
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const saveSystemSettings = async (event) => {
    event.preventDefault();

    if (!isAdmin) return;

    setSavingSettings(true);
    setMessage({ type: "", text: "" });

    try {
      const response = await api.put("/settings", settings);

      if (response.data.settings) {
        setSettings(response.data.settings);
      }

      notify(
        "success",
        response.data.message || "System settings saved successfully."
      );
    } catch (error) {
      notify(
        "error",
        error.response?.data?.message || "Unable to save system settings."
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const tabs = [
  { id: "profile", label: "Personal Account", icon: User },
  { id: "security", label: "Security", icon: Lock },
  { id: "appearance", label: "Appearance", icon: SettingsIcon },
  ...(isAdmin
    ? [
        { id: "business", label: "Business Details", icon: Building2 },
        { id: "inventory", label: "Inventory", icon: Package },
        { id: "notifications", label: "Notifications", icon: Bell },
      ]
    : []),
];

  const tabButton = (tab) => {
    const Icon = tab.icon;

    return (
      <button
        key={tab.id}
        type="button"
        onClick={() => {
          setActiveTab(tab.id);
          setMessage({ type: "", text: "" });
        }}
        className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
          activeTab === tab.id
            ? "bg-blue-50 text-blue-700"
            : "text-gray-600 hover:bg-gray-50"
        }`}
      >
        <Icon size={18} />
        {tab.label}
      </button>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#f6f8fc]">
      <Sidebar
  collapsed={collapsed}
  setCollapsed={setCollapsed}
  user={user}
/>

      <div className="min-w-0 flex-1">
        <Topbar
          user={user}
          onMenuClick={() => setMobileMenu(true)}
        />

        <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
                <SettingsIcon size={23} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Settings
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Manage your account and system preferences.
                </p>
              </div>
            </div>
          </div>

          {message.text && (
            <div
              className={`flex items-center gap-3 rounded-xl border p-4 text-sm ${
                message.type === "success"
                  ? "border-green-200 bg-green-50 text-green-700"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {message.type === "success" ? (
                <CheckCircle2 size={19} />
              ) : (
                <AlertCircle size={19} />
              )}
              {message.text}
            </div>
          )}

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
            <aside className="rounded-2xl border border-gray-100 bg-white p-3 shadow-sm">
              <p className="px-4 pb-3 pt-2 text-xs font-bold uppercase tracking-wider text-gray-400">
                Account Settings
              </p>

              <div className="space-y-1">
                {tabs.map(tabButton)}
              </div>

              <div className="mt-5 border-t border-gray-100 px-4 pt-4">
                <p className="text-xs text-gray-500">Signed in as</p>
                <p className="mt-1 truncate text-sm font-semibold text-gray-800">
                  {user?.name || "User"}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {user?.role || "Staff"}
                </p>
              </div>
            </aside>

            <section className="min-w-0 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
              {activeTab === "profile" && (
                <>
                  <div className="mb-6">
                    <h2 className="text-lg font-bold text-gray-900">
                      Personal Account
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Update your personal information.
                    </p>
                  </div>

                  {loadingProfile ? (
                    <div className="flex items-center gap-2 py-10 text-sm text-gray-500">
                      <Loader2 className="animate-spin" size={18} />
                      Loading profile...
                    </div>
                  ) : (
                    <form onSubmit={saveProfile} className="max-w-2xl space-y-5">
                      <Field
                        label="Full Name"
                        value={profile.name}
                        onChange={(e) =>
                          updateProfileField("name", e.target.value)
                        }
                        placeholder="Enter your full name"
                      />

                      <Field
                        label="Email Address"
                        type="email"
                        value={profile.email}
                        onChange={(e) =>
                          updateProfileField("email", e.target.value)
                        }
                        placeholder="Enter your email"
                      />

                      <Field
                        label="Phone Number"
                        value={profile.phone}
                        onChange={(e) =>
                          updateProfileField("phone", e.target.value)
                        }
                        placeholder="Enter your phone number"
                      />

                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                      >
                        {savingProfile ? (
                          <Loader2 className="animate-spin" size={17} />
                        ) : (
                          <Save size={17} />
                        )}
                        Save Profile
                      </button>
                    </form>
                  )}
                </>
              )}

              {activeTab === "security" && (
                <>
                  <div className="mb-6">
                    <h2 className="text-lg font-bold text-gray-900">
                      Password & Security
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Change your account password.
                    </p>
                  </div>

                  <form onSubmit={changePassword} className="max-w-2xl space-y-5">
                    {[
                      {
                        key: "currentPassword",
                        label: "Current Password",
                      },
                      {
                        key: "newPassword",
                        label: "New Password",
                      },
                      {
                        key: "confirmPassword",
                        label: "Confirm New Password",
                      },
                    ].map((item) => (
                      <label key={item.key} className="block">
                        <span className="mb-2 block text-sm font-medium text-gray-700">
                          {item.label}
                        </span>

                        <div className="relative">
                          <input
                            required
                            type={showPasswords ? "text" : "password"}
                            value={password[item.key]}
                            onChange={(e) =>
                              setPassword((previous) => ({
                                ...previous,
                                [item.key]: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-gray-200 px-4 py-3 pr-12 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            placeholder={`Enter ${item.label.toLowerCase()}`}
                          />

                          <button
                            type="button"
                            onClick={() =>
                              setShowPasswords((previous) => !previous)
                            }
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                            aria-label="Toggle password visibility"
                          >
                            {showPasswords ? (
                              <EyeOff size={18} />
                            ) : (
                              <Eye size={18} />
                            )}
                          </button>
                        </div>
                      </label>
                    ))}

                    <p className="text-xs text-gray-500">
                      Your new password must contain at least 8 characters.
                    </p>

                    <button
                      type="submit"
                      disabled={savingPassword}
                      className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {savingPassword ? (
                        <Loader2 className="animate-spin" size={17} />
                      ) : (
                        <Lock size={17} />
                      )}
                      Update Password
                    </button>
                  </form>
                </>
              )}

              {activeTab === "business" && isAdmin && (
                <>
                  <div className="mb-6">
                    <h2 className="text-lg font-bold text-gray-900">
                      Business Details
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Configure your business information.
                    </p>
                  </div>

                  {loadingSettings ? (
                    <p className="py-8 text-sm text-gray-500">
                      Loading system settings...
                    </p>
                  ) : (
                    <form onSubmit={saveSystemSettings} className="max-w-2xl space-y-5">
                      <Field
                        label="Business Name"
                        value={settings.business.name}
                        onChange={(e) =>
                          updateSetting("business", "name", e.target.value)
                        }
                        placeholder="Enter business name"
                      />

                      <Field
                        label="Business Email"
                        type="email"
                        value={settings.business.email}
                        onChange={(e) =>
                          updateSetting("business", "email", e.target.value)
                        }
                        placeholder="business@example.com"
                      />

                      <Field
                        label="Business Phone"
                        value={settings.business.phone}
                        onChange={(e) =>
                          updateSetting("business", "phone", e.target.value)
                        }
                        placeholder="Enter business phone"
                      />

                      <label className="block">
                        <span className="mb-2 block text-sm font-medium text-gray-700">
                          Business Address
                        </span>
                        <textarea
                          rows={3}
                          value={settings.business.address}
                          onChange={(e) =>
                            updateSetting("business", "address", e.target.value)
                          }
                          className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                          placeholder="Enter business address"
                        />
                      </label>

                      <button
                        type="submit"
                        disabled={savingSettings || loadingSettings}
                        className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                      >
                        <Save size={17} />
                        Save Business Details
                      </button>
                    </form>
                  )}
                </>
              )}

              {activeTab === "inventory" && isAdmin && (
                <>
                  <div className="mb-6">
                    <h2 className="text-lg font-bold text-gray-900">
                      Inventory Preferences
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Configure stock and expiry alert preferences.
                    </p>
                  </div>

                  {loadingSettings ? (
                    <p className="py-8 text-sm text-gray-500">
                      Loading system settings...
                    </p>
                  ) : (
                    <form onSubmit={saveSystemSettings} className="max-w-2xl space-y-6">
                      <Field
                        label="Low Stock Threshold"
                        type="number"
                        min="0"
                        value={settings.inventory.lowStockThreshold}
                        onChange={(e) =>
                          updateSetting(
                            "inventory",
                            "lowStockThreshold",
                            e.target.value
                          )
                        }
                      />

                      <Field
                        label="Expiry Alert Days"
                        type="number"
                        min="1"
                        value={settings.inventory.expiryAlertDays}
                        onChange={(e) =>
                          updateSetting(
                            "inventory",
                            "expiryAlertDays",
                            e.target.value
                          )
                        }
                      />

                      <div className="rounded-xl border border-gray-100 px-4">
                        <Toggle
                          label="Enable Low Stock Alerts"
                          description="Store your preference for low-stock alerts."
                          checked={settings.inventory.enableLowStockAlerts}
                          onChange={(value) =>
                            updateSetting(
                              "inventory",
                              "enableLowStockAlerts",
                              value
                            )
                          }
                        />

                        <Toggle
                          label="Enable Expiry Alerts"
                          description="Store your preference for expiry alerts."
                          checked={settings.inventory.enableExpiryAlerts}
                          onChange={(value) =>
                            updateSetting(
                              "inventory",
                              "enableExpiryAlerts",
                              value
                            )
                          }
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={savingSettings || loadingSettings}
                        className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                      >
                        <Save size={17} />
                        Save Inventory Settings
                      </button>
                    </form>
                  )}
                </>
              )}

              {activeTab === "notifications" && isAdmin && (
                <>
                  <div className="mb-6">
                    <h2 className="text-lg font-bold text-gray-900">
                      Notification Preferences
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Manage your preferred notification settings.
                    </p>
                  </div>

                  {loadingSettings ? (
                    <p className="py-8 text-sm text-gray-500">
                      Loading system settings...
                    </p>
                  ) : (
                    <form onSubmit={saveSystemSettings} className="max-w-2xl space-y-6">
                      <div className="rounded-xl border border-gray-100 px-4">
                        <Toggle
                          label="Email Notifications"
                          description="Preference for email notifications."
                          checked={settings.notifications.emailNotifications}
                          onChange={(value) =>
                            updateSetting(
                              "notifications",
                              "emailNotifications",
                              value
                            )
                          }
                        />

                        <Toggle
                          label="Stock Notifications"
                          description="Notifications related to stock levels."
                          checked={settings.notifications.stockNotifications}
                          onChange={(value) =>
                            updateSetting(
                              "notifications",
                              "stockNotifications",
                              value
                            )
                          }
                        />

                        <Toggle
                          label="Expiry Notifications"
                          description="Notifications related to product expiry."
                          checked={settings.notifications.expiryNotifications}
                          onChange={(value) =>
                            updateSetting(
                              "notifications",
                              "expiryNotifications",
                              value
                            )
                          }
                        />

                        <Toggle
                          label="Sales Notifications"
                          description="Notifications related to sales."
                          checked={settings.notifications.salesNotifications}
                          onChange={(value) =>
                            updateSetting(
                              "notifications",
                              "salesNotifications",
                              value
                            )
                          }
                        />

                        <Toggle
                          label="Purchase Notifications"
                          description="Notifications related to purchases."
                          checked={settings.notifications.purchaseNotifications}
                          onChange={(value) =>
                            updateSetting(
                              "notifications",
                              "purchaseNotifications",
                              value
                            )
                          }
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={savingSettings || loadingSettings}
                        className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                      >
                        <Save size={17} />
                        Save Notification Settings
                      </button>
                    </form>
                  )}
                </>
              )}

              {activeTab === "appearance" && (
  <div className="max-w-2xl">
    <div className="mb-6">
      <h2 className="text-lg font-bold text-gray-900">
        Appearance Settings
      </h2>
      <p className="mt-1 text-sm text-gray-500">
        Personalize how SISM looks on your device.
      </p>
    </div>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <button
        type="button"
        onClick={() => setTheme("light")}
        className={`rounded-2xl border-2 p-5 text-left transition ${
          theme === "light"
            ? "border-blue-600 bg-blue-50"
            : "border-gray-200 bg-white hover:border-blue-300"
        }`}
      >
        <Sun size={25} className="mb-4 text-amber-500" />
        <h3 className="font-bold text-gray-900">Light Mode</h3>
        <p className="mt-1 text-xs text-gray-500">
          Clean and bright appearance.
        </p>
        {theme === "light" && (
          <p className="mt-3 text-xs font-bold text-blue-600">
            ✓ Currently selected
          </p>
        )}
      </button>

      <button
        type="button"
        onClick={() => setTheme("dark")}
        className={`rounded-2xl border-2 p-5 text-left transition ${
          theme === "dark"
            ? "border-blue-500 bg-slate-800"
            : "border-gray-200 bg-white hover:border-blue-300"
        }`}
      >
        <Moon size={25} className="mb-4 text-blue-500" />
        <h3 className={`font-bold ${
          theme === "dark" ? "text-white" : "text-gray-900"
        }`}>
          Dark Mode
        </h3>
        <p className={`mt-1 text-xs ${
          theme === "dark" ? "text-slate-300" : "text-gray-500"
        }`}>
          Comfortable dark appearance.
        </p>
        {theme === "dark" && (
          <p className="mt-3 text-xs font-bold text-blue-400">
            ✓ Currently selected
          </p>
        )}
      </button>
    </div>

    <p className="mt-5 text-xs text-gray-500">
      Your theme preference is saved automatically and applies across SISM.
    </p>
  </div>
)}

            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
