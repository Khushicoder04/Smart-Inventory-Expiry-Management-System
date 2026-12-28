
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Cookie, Settings, X } from "lucide-react";

const CONSENT_KEY = "sism_cookie_consent";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [customizing, setCustomizing] = useState(false);

  useEffect(() => {
    const savedConsent = localStorage.getItem(CONSENT_KEY);

    if (!savedConsent) {
      setVisible(true);
    }
  }, []);

  const saveConsent = (choice) => {
    const consent = {
      necessary: true,
      analytics: false,
      advertising: false,
      choice,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
    setVisible(false);
    setCustomizing(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[100] mx-auto max-w-4xl">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Cookie size={23} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">
                Your Privacy Matters
              </h2>

              <button
                type="button"
                onClick={() => saveConsent("rejected_optional")}
                aria-label="Close cookie notice and reject optional cookies"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            <p className="mt-2 text-sm leading-6 text-slate-600">
              SISM uses essential cookies to keep your account secure and
              maintain your login session. We currently do not use optional
              analytics or advertising cookies. Your choice is saved in
              your browser.
            </p>

            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <Link
                to="/privacy-policy"
                className="font-medium text-blue-600 hover:underline"
              >
                Privacy Policy
              </Link>
              <Link
                to="/cookie-policy"
                className="font-medium text-blue-600 hover:underline"
              >
                Cookie Policy
              </Link>
            </div>

            {customizing && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="font-semibold text-slate-800">
                  Cookie preferences
                </h3>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      Essential cookies
                    </p>
                    <p className="text-xs text-slate-500">
                      Required for authentication and security.
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-600">
                    Always active
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      Optional analytics cookies
                    </p>
                    <p className="text-xs text-slate-500">
                      Not currently used by SISM.
                    </p>
                  </div>
                  <span className="text-xs text-slate-500">Unavailable</span>
                </div>

                <button
                  type="button"
                  onClick={() => saveConsent("customized")}
                  className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Save Preferences
                </button>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => saveConsent("accepted_all")}
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Accept All
              </button>

              <button
                type="button"
                onClick={() => saveConsent("rejected_optional")}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reject Optional
              </button>

              <button
                type="button"
                onClick={() => setCustomizing(!customizing)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Settings size={16} />
                Customize
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
