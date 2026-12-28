
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Lock,
  Database,
  Cookie,
  UserCheck,
  Mail,
  ArrowLeft,
} from "lucide-react";

const sections = [
  {
    icon: Database,
    title: "1. Information We Collect",
    content: [
      "Account information such as your name, email address, phone number and password.",
      "Business information entered into SISM, including products, suppliers, purchases, sales and inventory records.",
      "Technical information needed to operate the application, such as authentication and session information.",
    ],
  },
  {
    icon: SettingsIconPlaceholder,
    title: "2. How We Use Information",
    content: [
      "To create and manage user accounts.",
      "To provide inventory, expiry tracking, reporting and business management features.",
      "To authenticate users and protect access to authorized areas.",
      "To maintain application performance and troubleshoot technical problems.",
    ],
  },
  {
    icon: Cookie,
    title: "3. Cookies and Authentication",
    content: [
      "SISM uses an HttpOnly authentication cookie named sism_token to maintain login sessions.",
      "The authentication cookie is used to verify your identity when you access protected application features.",
      "The cookie is configured with an expiry period and appropriate security attributes.",
      "Optional analytics or advertising cookies are not assumed to be used by the current application.",
    ],
  },
  {
    icon: Lock,
    title: "4. Data Storage and Security",
    content: [
      "SISM stores application records using MongoDB.",
      "Passwords are protected using password hashing rather than being stored as plain text.",
      "Authentication uses signed JSON Web Tokens stored in HttpOnly cookies.",
      "We use reasonable technical measures to protect information, but no internet-based system can guarantee absolute security.",
    ],
  },
  {
    icon: UserCheck,
    title: "5. Data Access and Retention",
    content: [
      "Access to business and account information is controlled through user authentication and role-based permissions.",
      "Information is retained while needed to operate the application and fulfill legitimate business purposes.",
      "Account deletion and data removal requests should be handled by the system administrator.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "6. Your Privacy Choices",
    content: [
      "You can update your personal profile information through Settings.",
      "You can request assistance from the system administrator regarding account information.",
      "You can log out to end your current authenticated session.",
    ],
  },
];

function SettingsIconPlaceholder() {
  return <UserCheck />;
}

export default function PrivacyPolicy() {
  return (
    <main className="min-h-screen bg-[#f6f8fc] px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/login"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          <ArrowLeft size={17} />
          Back to Login
        </Link>

        <header className="mb-8 rounded-3xl bg-[#071329] p-8 text-white sm:p-12">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500">
            <ShieldCheck size={30} />
          </div>

          <p className="text-xs font-bold uppercase tracking-[3px] text-blue-300">
            SISM · Privacy and Security
          </p>

          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
            Privacy Policy
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300">
            This policy explains how Smart Inventory and Expiry Management
            System (SISM) collects, uses, stores and protects information
            when you use the application.
          </p>

          <p className="mt-6 text-xs text-slate-400">
            Last updated: December 28, 2026
          </p>
        </header>

        <section className="mb-6 rounded-2xl border border-blue-100 bg-blue-50 p-5">
          <p className="text-sm leading-7 text-blue-900">
            <strong>Important:</strong> SISM is an inventory management
            application. Business records may contain information entered
            by your organization. Only authorized users should access
            those records.
          </p>
        </section>

        <div className="space-y-4">
          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <article
                key={section.title}
                className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8"
              >
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon size={22} />
                  </div>

                  <h2 className="text-lg font-bold text-gray-900">
                    {section.title}
                  </h2>
                </div>

                <ul className="space-y-3 pl-5 text-sm leading-7 text-gray-600">
                  {section.content.map((item) => (
                    <li key={item} className="list-disc">
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <Mail className="text-blue-600" size={22} />
            <h2 className="text-lg font-bold text-gray-900">
              7. Contact and Privacy Questions
            </h2>
          </div>

          <p className="mt-4 text-sm leading-7 text-gray-600">
            For questions about your information, account access or privacy
            requests, contact your organization's SISM administrator.
            A designated privacy contact should be added before public
            production deployment.
          </p>
        </section>

        <footer className="mt-8 border-t border-gray-200 py-6 text-center text-xs text-gray-500">
          © 2026 SISM · Smart Inventory & Expiry Management System
          <div className="mt-3">
            <Link
              to="/login"
              className="font-medium text-blue-600 hover:underline"
            >
              Return to Login
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
