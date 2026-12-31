import { useEffect, useState } from "react";
import {
  BarChart3,
  Bell,
  Bookmark,
  ClipboardList,
  Database,
  FileText,
  Lightbulb,
  Lock,
  LogOut,
  Menu,
  Package,
  Server,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  Workflow,
  X,
} from "lucide-react";
import {
  checkAiServerHealth,
  DEMO_ACCOUNTS,
  getBackendSettings,
  getCurrentUser,
  getNotifications,
  loginDemoRole,
  loginUser,
  markAllNotificationsRead,
  markNotificationRead,
  registerUser,
  resetAllDemoData,
  setBackendSettings,
} from "./api";
import EntrepreneurDashboard from "./components/EntrepreneurDashboard";
import ProjectDocumentationPage from "./components/ProjectDocumentationPage";
import SellerDashboard from "./components/SellerDashboard";
import {
  NotificationsBell,
  SafeImage,
  SettingsModal,
  ToastBanner,
} from "./components/UiPrimitives";
import RetailerDashboard from "./RetailerDashboard";
import WholesalerDashboard from "./WholesalerDashboard";
import { LanguageSelector, useLanguage } from "./i18n";

const ROLE_LABELS = {
  retailer: "Retailer",
  wholesaler: "Wholesaler",
  seller: "Homemade Product Seller",
  entrepreneur: "New Entrepreneur",
};

const ROLE_NAV = {
  retailer: [
    { id: "order", label: "Wholesale Orders", icon: ClipboardList },
    { id: "orders", label: "Order History", icon: Package },
    { id: "insights", label: "Smart Alerts", icon: Bell },
    { id: "homemade", label: "Homemade Store", icon: ShoppingBag },
  ],
  wholesaler: [
    { id: "orders", label: "Incoming Orders", icon: ClipboardList },
    { id: "inventory", label: "Catalogue & Stock", icon: Package },
    { id: "private", label: "Private Records", icon: Lock },
    { id: "analytics", label: "Alerts & Analytics", icon: BarChart3 },
    { id: "analyst", label: "AI Analyst", icon: Sparkles },
    { id: "automations", label: "Automations", icon: Workflow },
    { id: "homemade", label: "Homemade Store", icon: ShoppingBag },
    { id: "profile", label: "Shop Profile", icon: Store },
  ],
  seller: [
    { id: "orders", label: "Incoming Orders", icon: ClipboardList },
    { id: "listings", label: "My Listings", icon: ShoppingBag },
    { id: "profile", label: "Store Profile", icon: Store },
    { id: "automations", label: "Automations", icon: Workflow },
  ],
  entrepreneur: [
    { id: "advisor", label: "AI Business Advisor", icon: Lightbulb },
    { id: "saved", label: "Saved Plans", icon: Bookmark },
  ],
};

function DashboardShell({
  user,
  token,
  onLogout,
  connSettings,
  geminiConfigured,
  onUpdateSettings,
  onResetDemo,
  onOpenDocs,
  onToast,
}) {
  const { t } = useLanguage();
  const navItems = ROLE_NAV[user.role] || [];
  const [activeTab, setActiveTab] = useState(navItems[0]?.id || "orders");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const loadNotifications = () => {
    getNotifications(token)
      .then(setNotifications)
      .catch(() => {});
  };

  useEffect(() => {
    setActiveTab(ROLE_NAV[user.role]?.[0]?.id || "orders");
    loadNotifications();
  }, [user.id, token]);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(token, id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      onToast(err.message, "error");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead(token);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      onToast("All notifications marked as read.", "info");
    } catch (err) {
      onToast(err.message, "error");
    }
  };

  const activeNavObj = navItems.find((item) => item.id === activeTab) || navItems[0];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <span className="text-lg font-bold tracking-tight text-indigo-600 whitespace-nowrap">
          SmartOrder
        </span>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-4 pb-2">
        <p className="text-[11px] font-medium text-slate-400">
          {t(`role_${user.role}`, ROLE_LABELS[user.role])}
        </p>
        <p className="truncate text-sm font-semibold text-slate-900">
          {user.shop_label || user.name}
        </p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                active
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? "text-indigo-600" : "text-slate-400"}`} />
              <span className="truncate">{t(`nav_${item.id}`, item.label)}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-3 space-y-2">
        <button
          onClick={() => setSettingsOpen(true)}
          className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
        >
          <span className="flex items-center gap-1.5 truncate">
            {connSettings.mode === "live" ? (
              <Server className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            ) : (
              <Database className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
            )}
            <span className="truncate">
              {connSettings.mode === "live" ? t("liveBackendMode") : t("previewDemoMode")}
            </span>
          </span>
          <Settings className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        </button>

        <button
          onClick={onOpenDocs}
          className="flex w-full items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
        >
          <FileText className="h-4 w-4 shrink-0" />
          <span className="truncate">Project Docs PDF</span>
        </button>

        <button
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-4 w-4" />
          {t("signOut")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-64 max-w-[80vw] border-r border-slate-200 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                {activeNavObj ? t(`nav_${activeNavObj.id}`, activeNavObj.label) : "Dashboard"}
              </h1>
              <p className="hidden truncate text-[11px] text-slate-500 sm:block">
                {t(`role_${user.role}`, ROLE_LABELS[user.role])} · {user.name}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setSettingsOpen(true)}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 md:inline-flex"
            >
              {connSettings.mode === "live" ? t("liveBackendMode") : t("previewDemoMode")}
            </button>

            <LanguageSelector compact />

            <NotificationsBell
              notifications={notifications}
              onMarkRead={handleMarkRead}
              onMarkAllRead={handleMarkAllRead}
              onRefresh={loadNotifications}
            />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {user.role === "wholesaler" ? (
            <WholesalerDashboard
              token={token}
              user={user}
              activeTab={activeTab}
              onToast={onToast}
              onDataChanged={loadNotifications}
            />
          ) : user.role === "retailer" ? (
            <RetailerDashboard
              token={token}
              user={user}
              activeTab={activeTab}
              onToast={onToast}
              onDataChanged={loadNotifications}
              notifications={notifications}
              onNavigateTab={setActiveTab}
            />
          ) : user.role === "seller" ? (
            <SellerDashboard
              token={token}
              activeTab={activeTab}
              onToast={onToast}
              onDataChanged={loadNotifications}
            />
          ) : (
            <EntrepreneurDashboard
              token={token}
              activeTab={activeTab}
              onToast={onToast}
            />
          )}
        </main>
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        mode={connSettings.mode}
        liveUrl={connSettings.liveUrl}
        geminiConfigured={geminiConfigured}
        onUpdateSettings={onUpdateSettings}
        onResetDemo={onResetDemo}
      />
    </div>
  );
}

export default function App() {
  const { t } = useLanguage();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("smartorder_token") || "");
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [connSettings, setConnSettings] = useState(() => getBackendSettings());
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showDocs, setShowDocs] = useState(
    () => typeof window !== "undefined" && (window.location.hash === "#docs" || new URLSearchParams(window.location.search).get("docs") === "1")
  );

  const openDocs = () => {
    setShowDocs(true);
    try {
      window.history.replaceState(null, "", "#docs");
    } catch {
      // ignore
    }
  };

  const closeDocs = () => {
    setShowDocs(false);
    try {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch {
      // ignore
    }
  };

  const [form, setForm] = useState({
    name: "",
    shop_name: "",
    city: "Coimbatore",
    email: "",
    phone: "",
    password: "",
    role: "retailer",
  });

  const showToast = (message, type = "info") => {
    setToast({ message, type, id: Date.now() });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    checkAiServerHealth().then((info) => {
      setGeminiConfigured(Boolean(info.gemini_configured));
    });
  }, []);

  useEffect(() => {
    if (!token) return;
    getCurrentUser(token)
      .then((u) => setUser(u))
      .catch(() => {
        localStorage.removeItem("smartorder_token");
        setToken("");
        setUser(null);
      });
  }, [token]);

  const handleUpdateSettings = (next) => {
    setBackendSettings(next);
    setConnSettings(getBackendSettings());
  };

  const handleResetDemo = () => {
    resetAllDemoData();
    localStorage.removeItem("smartorder_token");
    setToken("");
    setUser(null);
    showToast("Sample Coimbatore marketplace data reset to defaults.", "success");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isRegister) {
        await registerUser(form);
        setIsRegister(false);
        showToast("Account created! Please sign in.", "success");
      } else {
        const data = await loginUser({ email: form.email, password: form.password });
        localStorage.setItem("smartorder_token", data.access_token);
        setToken(data.access_token);
        setUser(data.user);
        showToast(`Welcome back, ${data.user.name}.`, "success");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role) => {
    setError("");
    setLoading(true);
    try {
      const data = await loginDemoRole(role);
      localStorage.setItem("smartorder_token", data.access_token);
      setToken(data.access_token);
      setUser(data.user);
      showToast(`Signed in as ${t(`role_${role}`, ROLE_LABELS[role])} (${data.user.shop_label || data.user.name}).`, "success");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("smartorder_token");
    setToken("");
    setUser(null);
  };

  if (showDocs) {
    return (
      <>
        <ProjectDocumentationPage onBack={closeDocs} onToast={showToast} />
        <ToastBanner toast={toast} onClose={() => setToast(null)} />
      </>
    );
  }

  if (user) {
    return (
      <>
        <DashboardShell
          user={user}
          token={token}
          onLogout={handleLogout}
          connSettings={connSettings}
          geminiConfigured={geminiConfigured}
          onUpdateSettings={handleUpdateSettings}
          onResetDemo={handleResetDemo}
          onOpenDocs={openDocs}
          onToast={showToast}
        />
        <ToastBanner toast={toast} onClose={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto grid min-h-screen max-w-6xl items-stretch lg:grid-cols-2">
        {/* Left: Editorial Hero Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-900 p-10 text-white lg:flex">
          <SafeImage
            src="/images/wholesale_hero.jpg"
            alt="Organized Indian wholesale grocery warehouse"
            fallbackLabel="SmartOrder Warehouse"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/75 to-slate-900/50" />

          <div className="relative z-10">
            <span className="text-xl font-bold tracking-tight text-white">SmartOrder</span>
            <p className="mt-1 text-xs text-slate-300">
              AI-Powered Wholesale Marketplace & Business Automation
            </p>
          </div>

          <div className="relative z-10 max-w-md">
            <h2 className="text-balance text-3xl font-semibold leading-tight text-white">
              Structured grocery ordering for modern Indian trade.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Retailers submit typed, voice, or handwritten grocery lists without in-app price negotiation. Wholesalers pack and notify in one click, while homemade sellers run a separate direct marketplace.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/15 pt-6 text-xs text-slate-200">
              <div>
                <p className="font-semibold text-white">AI Smart Order</p>
                <p className="mt-0.5 text-slate-300">Text, voice & photo parsing with human review</p>
              </div>
              <div>
                <p className="font-semibold text-white">Role Isolation</p>
                <p className="mt-0.5 text-slate-300">Private rate books & separate homemade store</p>
              </div>
              <div>
                <p className="font-semibold text-white">Stock & Expiry BI</p>
                <p className="mt-0.5 text-slate-300">Reorder alerts, charts & Gemini analyst</p>
              </div>
              <div>
                <p className="font-semibold text-white">Event Automations</p>
                <p className="mt-0.5 text-slate-300">One-click packing alerts & rule logs</p>
              </div>
            </div>
          </div>

          <div className="relative z-10 text-xs text-slate-400">
            Pre-loaded with Coimbatore sample data for instant testing.
          </div>
        </div>

        {/* Right: Auth Card + Instant Demo Logins */}
        <div className="flex flex-col justify-center p-6 sm:p-10">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-6 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 lg:text-xl">
                  <span className="text-indigo-600 lg:hidden">SmartOrder · </span>
                  {isRegister ? t("createAccountTitle") : t("signInTitle")}
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  {isRegister
                    ? "Register as a retailer, wholesaler, seller, or entrepreneur."
                    : "Use your account or jump right in with a Demo Login below."}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <LanguageSelector compact />
                <button
                  onClick={() => setSettingsOpen(true)}
                  title="Connection settings"
                  className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                >
                  <Settings className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Connection Mode Indicator */}
            <div className="mb-5 flex items-center gap-2">
              <button
                onClick={() => setSettingsOpen(true)}
                className="flex min-w-0 flex-1 items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-left text-xs transition hover:border-indigo-300"
              >
                <span className="flex min-w-0 items-center gap-2 truncate font-medium text-slate-700">
                  {connSettings.mode === "live" ? (
                    <Server className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <Database className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  )}
                  <span className="truncate">
                    {connSettings.mode === "live"
                      ? t("liveBackendMode")
                      : t("previewDemoMode")}
                  </span>
                </span>
                <span className="ml-2 shrink-0 text-[11px] font-medium text-indigo-600">{t("configure")}</span>
              </button>

              <button
                type="button"
                onClick={openDocs}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                <FileText className="h-3.5 w-3.5" />
                Docs PDF
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6"
            >
              {isRegister && (
                <>
                  <input
                    required
                    placeholder="Full Name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      required
                      placeholder="Mobile Number"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                    <input
                      placeholder="City"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="retailer">{t("role_retailer")}</option>
                    <option value="wholesaler">{t("role_wholesaler")}</option>
                    <option value="seller">{t("role_seller")}</option>
                    <option value="entrepreneur">{t("role_entrepreneur")}</option>
                  </select>
                </>
              )}

              <input
                type="email"
                required
                placeholder="Email Address"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="password"
                required
                placeholder="Password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? "..." : isRegister ? t("registerBtn") : t("signInBtn")}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError("");
                }}
                className="w-full pt-1 text-center text-xs font-medium text-indigo-600 hover:underline"
              >
                {isRegister
                  ? "Already have an account? Sign in"
                  : "New to SmartOrder? Register an account"}
              </button>
            </form>

            {/* Quick Demo Login Buttons */}
            <div className="mt-6">
              <p className="mb-2.5 text-xs font-semibold text-slate-600">
                {t("demoLoginHeading")}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin(acc.role)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40 disabled:opacity-50"
                  >
                    <p className="text-xs font-semibold text-slate-900">{t(`role_${acc.role}`, acc.label)}</p>
                    <p className="truncate text-[11px] text-slate-500">{acc.shop}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        mode={connSettings.mode}
        liveUrl={connSettings.liveUrl}
        geminiConfigured={geminiConfigured}
        onUpdateSettings={handleUpdateSettings}
        onResetDemo={handleResetDemo}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}