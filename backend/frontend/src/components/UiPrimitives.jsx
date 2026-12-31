import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Database,
  Info,
  Package,
  RefreshCw,
  Server,
  Sparkles,
  X,
} from "lucide-react";
import { formatRelativeTime } from "../demoStore";
import { probeFastApiBackend } from "../api";
import { useLanguage } from "../i18n";

export function ToastBanner({ toast, onClose }) {
  if (!toast) return null;
  const styles = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    error: "border-red-200 bg-red-50 text-red-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    info: "border-indigo-200 bg-indigo-50 text-indigo-900",
  };
  const Icon =
    toast.type === "success"
      ? CheckCircle2
      : toast.type === "error" || toast.type === "warning"
        ? AlertTriangle
        : Info;

  return (
    <div className="fixed right-4 bottom-4 z-50 max-w-md animate-[fadeIn_160ms_ease-out]">
      <div
        className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${styles[toast.type] || styles.info}`}
        role="status"
      >
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="flex-1 leading-snug">{toast.message}</p>
        <button
          onClick={onClose}
          aria-label="Dismiss notification"
          className="rounded p-0.5 opacity-70 transition hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function SafeImage({ src, alt, className = "", fallbackLabel = "Product" }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 ${className}`}
        aria-label={alt}
      >
        <Package className="h-7 w-7 stroke-[1.5]" />
        <span className="mt-1 px-2 text-center text-xs font-medium text-slate-500">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

const STATUS_MAP = {
  placed: { label: "Placed", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  confirmed: { label: "Confirmed", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  packed: { label: "Packed", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  out_for_delivery: { label: "Out for Delivery", cls: "bg-sky-50 text-sky-800 border-sky-200" },
  delivered: { label: "Delivered", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancelled: { label: "Cancelled", cls: "bg-red-50 text-red-700 border-red-200" },
  accepted: { label: "Accepted", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  preparing: { label: "Preparing", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  "out for delivery": { label: "Out for Delivery", cls: "bg-sky-50 text-sky-800 border-sky-200" },
  "ready for pickup": { label: "Ready for Pickup", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  matched: { label: "matched", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  unmatched: { label: "unmatched", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  needs_review: { label: "needs_review", cls: "bg-amber-50 text-amber-800 border-amber-300" },
  executed: { label: "Executed", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  skipped_disabled: { label: "Skipped (Rule Off)", cls: "bg-slate-100 text-slate-600 border-slate-200" },
};

export function StatusLabel({ status }) {
  const { translateStatus } = useLanguage();
  const key = String(status || "").toLowerCase();
  const entry = STATUS_MAP[key] || {
    label: String(status || "").replaceAll("_", " "),
    cls: "bg-slate-100 text-slate-700 border-slate-200",
  };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${entry.cls}`}
    >
      {translateStatus(status) || entry.label}
    </span>
  );
}

export function EmptyState({ icon: Icon = Package, title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-400 shadow-xs ring-1 ring-slate-200">
        <Icon className="h-5 w-5" />
      </div>
      <h4 className="mt-3 text-sm font-semibold text-slate-900">{title}</h4>
      {description && <p className="mt-1 max-w-sm text-xs text-slate-500">{description}</p>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function NotificationsBell({ notifications, onMarkRead, onMarkAllRead, onRefresh }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const unread = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="relative">
      <button
        onClick={() => {
          setOpen((v) => !v);
          if (!open && onRefresh) onRefresh();
        }}
        aria-label={t("notifications")}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="tabular-nums absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:w-96">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{t("notifications")}</p>
                <p className="text-xs text-slate-500">
                  {unread === 0 ? t("allCaughtUp") : `${unread} ${t("unreadUpdates")}`}
                </p>
              </div>
              {unread > 0 && (
                <button
                  onClick={onMarkAllRead}
                  className="text-xs font-medium text-indigo-600 hover:underline"
                >
                  {t("markAllRead")}
                </button>
              )}
            </div>

            <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-500">
                  {t("noNotifications")}
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`flex items-start gap-3 px-4 py-3 text-left transition ${
                      n.is_read ? "bg-white" : "bg-indigo-50/50"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`truncate text-xs font-semibold ${n.is_read ? "text-slate-700" : "text-slate-900"}`}>
                          {n.title}
                        </p>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {formatRelativeTime(n.created_at)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{n.message}</p>
                    </div>
                    {!n.is_read && (
                      <button
                        onClick={() => onMarkRead(n.id)}
                        title="Mark as read"
                        className="mt-0.5 rounded-md border border-slate-200 bg-white p-1 text-slate-500 hover:border-indigo-300 hover:text-indigo-600"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function SettingsModal({
  open,
  onClose,
  mode,
  liveUrl,
  geminiConfigured,
  onUpdateSettings,
  onResetDemo,
}) {
  const [urlInput, setUrlInput] = useState(liveUrl || "http://127.0.0.1:8000");
  const [testing, setTesting] = useState(false);
  const [probeResult, setProbeResult] = useState("");

  if (!open) return null;

  const handleTestLive = async () => {
    setTesting(true);
    setProbeResult("");
    const res = await probeFastApiBackend(urlInput);
    setTesting(false);
    if (res.reachable) {
      setProbeResult("Connected to FastAPI backend successfully.");
      onUpdateSettings({ mode: "live", liveUrl: res.url });
    } else {
      setProbeResult(
        `Unable to reach ${res.url} from this browser preview. Continuing in Preview Demo Mode (Local Persistence).`
      );
      onUpdateSettings({ mode: "demo", liveUrl: res.url });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Connection & Workspace Settings</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Manage backend persistence mode and view AI readiness.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                {mode === "live" ? (
                  <Server className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Database className="h-4 w-4 text-indigo-600" />
                )}
                <span>
                  {mode === "live"
                    ? "Live FastAPI Backend"
                    : "Preview Demo Mode (Local Persistence)"}
                </span>
              </div>
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                  mode === "live"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-indigo-200 bg-indigo-50 text-indigo-700"
                }`}
              >
                {mode === "live" ? "Live" : "Demo"}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              {mode === "live"
                ? `Connected to ${liveUrl}.`
                : "Changes persist locally in your browser so all dashboards, orders, notifications, and automations work immediately."}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                <span>Gemini AI Engine</span>
              </div>
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                  geminiConfigured
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                {geminiConfigured ? "Ready" : "Key Not Set"}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {geminiConfigured
                ? "AI Order Parsing, Vision OCR, Business Analyst, and Entrepreneur Advisor are active via server-side Gemini API."
                : "Configure GEMINI_API_KEY in Settings > Secrets to enable live AI generation and photo extraction."}
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              Optional Local FastAPI Server URL
            </label>
            <div className="flex gap-2">
              <input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="http://127.0.0.1:8000"
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
              <button
                onClick={handleTestLive}
                disabled={testing}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-50"
              >
                {testing && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                Test & Connect
              </button>
            </div>
            {probeResult && <p className="text-xs text-slate-600">{probeResult}</p>}
            {mode === "live" && (
              <button
                onClick={() => onUpdateSettings({ mode: "demo" })}
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                Switch back to Preview Demo Mode
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            onClick={() => {
              onResetDemo();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reset Sample Data
          </button>
          <button
            onClick={onClose}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
