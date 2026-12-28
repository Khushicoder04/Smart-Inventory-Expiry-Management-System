
import { Link } from "react-router-dom";
import { Cookie, ShieldCheck, Lock, Settings, ArrowLeft } from "lucide-react";

const sections = [
  {
    icon: Lock,
    title: "1. Essential Authentication Cookies",
    content:
      "SISM uses an essential first-party authentication cookie named sism_token. It helps keep your account signed in and allows the server to verify your identity when you use protected features.",
  },
  {
    icon: ShieldCheck,
    title: "2. Cookie Security",
    content:
      "The authentication cookie is configured as HttpOnly so browser JavaScript cannot read it. In production, it is configured as Secure so it is sent only over HTTPS. Its SameSite setting helps limit cross-site cookie requests.",
  },
  {
    icon: Settings,
    title: "3. Optional Cookies",
    content:
      "SISM does not currently use optional analytics or advertising cookies. If optional tracking features are introduced later, this policy should be updated and appropriate choices provided before those cookies are used.",
  },
  {
    icon: Cookie,
    title: "4. Cookie Duration",
    content:
      "The authentication cookie is configured to expire after seven days. Logging out clears the cookie from the current browser.",
  },
];

export default function CookiePolicy() {
  return (
    <div className="min-h-screen bg-slate-50 px-5 py-12 text-slate-800">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/login"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft size={17} />
          Back to Login
        </Link>

        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Cookie size={30} />
          </div>

          <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
            SISM · Legal Information
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Cookie Policy
          </h1>

          <p className="mt-3 text-sm text-slate-500">
            Last updated: December 28, 2026
          </p>

          <p className="mt-6 leading-7 text-slate-600">
            This Cookie Policy explains how Smart Inventory and Expiry
            Management System (SISM) uses cookies and similar browser
            technologies when you access the application.
          </p>

          <div className="mt-8 space-y-7">
            {sections.map((section) => {
              const Icon = section.icon;

              return (
                <section key={section.title}>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Icon size={20} />
                    </div>
                    <h2 className="text-lg font-semibold text-slate-800">
                      {section.title}
                    </h2>
                  </div>

                  <p className="mt-3 pl-0 text-sm leading-7 text-slate-600 sm:pl-[52px]">
                    {section.content}
                  </p>
                </section>
              );
            })}
          </div>

          <div className="mt-9 rounded-2xl bg-slate-50 p-5">
            <h2 className="font-semibold text-slate-800">
              Questions about cookies?
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Contact your SISM administrator for questions about the
              application's cookie practices.
            </p>
          </div>

          <div className="mt-8 border-t border-slate-200 pt-5">
            <Link
              to="/privacy-policy"
              className="text-sm font-medium text-blue-600 hover:text-blue-800"
            >
              Read our Privacy Policy →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
