
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";

import {
  Boxes,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ArrowRight,
  ShieldCheck,
  Activity,
  Package,
  TrendingUp,
  Sparkles,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login, googleLogin, loading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  // Email and password login
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const result = await login(email, password);

    if (result.success) {
      navigate("/dashboard");
    } else {
      setError(result.message);
    }
  };

  // Google login
  const handleGoogleSuccess = async (response) => {
    setError("");

    if (!response.credential) {
      setError("Google authentication failed. Please try again.");
      return;
    }

    const result = await googleLogin(response.credential);

    if (result.success) {
      navigate("/dashboard");
    } else {
      setError(result.message);
    }
  };

  const handleGoogleError = () => {
    setError("Google login failed. Please try again.");
  };

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">

      {/* LEFT BRAND PANEL */}
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#071329] px-12 py-10 text-white lg:flex xl:px-16">

        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-600/20 blur-[100px]" />
        <div className="absolute -bottom-40 right-0 h-[450px] w-[450px] rounded-full bg-indigo-600/20 blur-[120px]" />

        <div
          className="absolute right-0 top-0 h-full w-full opacity-[0.07]"
          style={{
            backgroundImage: "radial-gradient(#93c5fd 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500 shadow-lg shadow-blue-500/30">
            <Boxes size={27} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">SISM</h1>
            <p className="text-[10px] font-semibold uppercase tracking-[3px] text-blue-300">
              Inventory Intelligence
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl py-12">

          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-4 py-2 text-xs font-semibold text-blue-300">
            <Sparkles size={15} />
            SMART INVENTORY MANAGEMENT
          </div>

          <h2 className="text-5xl font-bold leading-[1.2] tracking-tight xl:text-6xl">
            Take control of
            <span className="block bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
              your inventory.
            </span>
          </h2>

          <p className="mt-7 max-w-lg text-base leading-8 text-slate-400 xl:text-lg">
            Manage products, monitor stock levels, track expiry dates
            and make smarter business decisions — all from one place.
          </p>

          {/* FEATURE CARDS */}
          <div className="mt-12 grid grid-cols-2 gap-4">

            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-md">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300">
                <Package size={21} />
              </div>
              <h3 className="font-semibold">Smart Stock</h3>
              <p className="mt-1 text-sm leading-6 text-slate-400">
                Monitor your inventory in one dashboard.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-md">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <Activity size={21} />
              </div>
              <h3 className="font-semibold">Expiry Alerts</h3>
              <p className="mt-1 text-sm leading-6 text-slate-400">
                Stay ahead of expiry and low-stock risks.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-md">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                <TrendingUp size={21} />
              </div>
              <h3 className="font-semibold">Business Insights</h3>
              <p className="mt-1 text-sm leading-6 text-slate-400">
                Understand sales and stock performance.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-md">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                <ShieldCheck size={21} />
              </div>
              <h3 className="font-semibold">Secure Access</h3>
              <p className="mt-1 text-sm leading-6 text-slate-400">
                Role-based access for your team.
              </p>
            </div>

          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-500">
          <span>© 2026 SISM. All rights reserved.</span>
          <span>Built for smarter businesses.</span>
        </div>
      </section>

      {/* RIGHT LOGIN PANEL */}
      <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-12">

        <div className="w-full max-w-md">

          {/* MOBILE BRAND */}
          <div className="mb-12 flex items-center gap-3 lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
              <Boxes size={26} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-900">SISM</h1>
              <p className="text-[10px] font-semibold uppercase tracking-[2px] text-slate-500">
                Inventory Intelligence
              </p>
            </div>
          </div>

          <div className="mb-8">
            <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <LockKeyhole size={23} />
            </div>

            <p className="text-sm font-bold uppercase tracking-[2px] text-blue-600">
              Welcome back
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Sign in to SISM
            </h2>

            <p className="mt-3 leading-7 text-slate-500">
              Enter your account details to access your inventory workspace.
            </p>
          </div>

          {/* EMAIL LOGIN */}
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* EMAIL */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  autoComplete="email"
                  className="w-full rounded-xl border border-slate-200 bg-white py-4 pl-12 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">
                  Password
                </label>

                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-blue-600 transition hover:text-blue-700 hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>

              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-200 bg-white py-4 pl-12 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-blue-600"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* ERROR */}
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600"
              >
                {error}
              </div>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 py-4 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-600/25 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In to Dashboard"}

              {!loading && (
                <ArrowRight
                  size={19}
                  className="transition group-hover:translate-x-1"
                />
              )}
            </button>
          </form>

          {/* DIVIDER */}
          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium text-slate-400">
              OR CONTINUE WITH
            </span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {/* GOOGLE LOGIN */}
          <div className="flex min-h-[44px] justify-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              useOneTap={false}
              theme="outline"
              size="large"
              shape="rectangular"
              text="continue_with"
              width="400"
            />
          </div>

          {/* SECURITY */}
          <div className="mt-9 flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck size={16} className="text-emerald-500" />
            Your account is protected with secure authentication.
          </div>

          {/* REGISTER */}
          <div className="mt-8 text-center">
            <p className="text-sm text-slate-500">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-blue-600 hover:text-blue-700"
              >
                Create an account
              </Link>
            </p>

            <p className="mt-8 text-xs text-slate-400">
              © 2026 SISM · Smart Inventory & Expiry Management
            </p>

            <div className="mt-3 flex justify-center gap-5 text-xs">
              <Link
                to="/privacy-policy"
                className="text-slate-500 hover:text-blue-600"
              >
                Privacy Policy
              </Link>

              <Link
                to="/cookie-policy"
                className="text-slate-500 hover:text-blue-600"
              >
                Cookie Policy
              </Link>
            </div>
          </div>

        </div>
      </section>
    </main>
  );
}
