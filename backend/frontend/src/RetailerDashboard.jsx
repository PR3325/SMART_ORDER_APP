import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  ClipboardList,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Store,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  createOrder,
  discoverWholesalers,
  getOrders,
  getPreferredWholesalers,
  getRetailerInsights,
  getWholesalerCatalogue,
  togglePreferredWholesaler,
} from "./api";
import { formatRelativeTime } from "./demoStore";
import AiSmartOrderPanel from "./components/AiSmartOrderPanel";
import HomemadeMarketplace from "./components/HomemadeMarketplace";
import SmartOrderBuddy from "./components/SmartOrderBuddy";
import { EmptyState, StatusLabel } from "./components/UiPrimitives";
import { useLanguage } from "./i18n";

const ORDER_STEPS = ["placed", "confirmed", "packed", "out_for_delivery", "delivered"];

export default function RetailerDashboard({
  token,
  user,
  activeTab,
  onToast,
  onDataChanged,
  notifications = [],
  onNavigateTab,
}) {
  const { t, translateStatus } = useLanguage();
  const [city, setCity] = useState("");
  const [query, setQuery] = useState("");
  const [onlyPreferred, setOnlyPreferred] = useState(false);
  const [wholesalers, setWholesalers] = useState([]);
  const [preferredIds, setPreferredIds] = useState([]);
  const [selected, setSelected] = useState(null);
  const [catalogue, setCatalogue] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderFilter, setOrderFilter] = useState("all");
  const [insights, setInsights] = useState({
    reorderReminders: [],
    expiryWatches: [],
    seasonalRecommendations: [],
  });
  const [cart, setCart] = useState([]);
  const [customItem, setCustomItem] = useState({
    product_name: "",
    requested_qty: 1,
    unit: "kg",
  });
  const [showAiPanel, setShowAiPanel] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadOrders = () =>
    getOrders(token)
      .then(setOrders)
      .catch((err) => onToast?.(err.message, "error"));

  const loadInsights = () =>
    getRetailerInsights(token)
      .then(setInsights)
      .catch(() => {});

  const handleSelectWholesaler = async (wholesaler) => {
    setSelected(wholesaler);
    setCart([]);
    try {
      const items = await getWholesalerCatalogue(token, wholesaler.user_id);
      setCatalogue(items);
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    try {
      const [results, prefs] = await Promise.all([
        discoverWholesalers(token, { city, q: query }),
        getPreferredWholesalers(token),
      ]);
      setWholesalers(results);
      setPreferredIds(prefs);
      if (!selected && results.length > 0) {
        const firstPref = results.find((w) => prefs.includes(w.user_id)) || results[0];
        await handleSelectWholesaler(firstPref);
      }
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  useEffect(() => {
    handleSearch();
    loadOrders();
    loadInsights();
  }, [token]);

  const handleTogglePreferred = async (e, wholesalerId) => {
    e.stopPropagation();
    try {
      const next = await togglePreferredWholesaler(token, wholesalerId);
      setPreferredIds(next);
      onToast?.(
        next.includes(wholesalerId)
          ? "Saved to preferred wholesalers."
          : "Removed from preferred wholesalers.",
        "info"
      );
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const addCatalogueItem = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product_id === product.id
            ? { ...i, requested_qty: Number(i.requested_qty) + 1 }
            : i
        );
      }
      return [
        ...prev,
        {
          product_id: product.id,
          product_name: product.name,
          requested_qty: 1,
          unit: product.unit,
        },
      ];
    });
  };

  const addCustomToCart = (e) => {
    e.preventDefault();
    if (!customItem.product_name.trim()) return;
    const qty = Number(customItem.requested_qty);
    if (!Number.isFinite(qty) || qty <= 0) {
      onToast?.("Enter a valid positive quantity.", "warning");
      return;
    }
    setCart((prev) => [
      ...prev,
      {
        product_id: null,
        product_name: customItem.product_name.trim(),
        requested_qty: qty,
        unit: customItem.unit.trim() || "kg",
      },
    ]);
    setCustomItem({ product_name: "", requested_qty: 1, unit: "kg" });
  };

  const handleAddReviewedItems = (reviewedItems) => {
    setCart((prev) => {
      const next = [...prev];
      for (const incoming of reviewedItems) {
        const matchIdx = next.findIndex(
          (i) =>
            (incoming.product_id && i.product_id === incoming.product_id) ||
            i.product_name.toLowerCase() === incoming.product_name.toLowerCase()
        );
        if (matchIdx >= 0) {
          next[matchIdx] = {
            ...next[matchIdx],
            requested_qty: Number(next[matchIdx].requested_qty) + Number(incoming.requested_qty),
          };
        } else {
          next.push(incoming);
        }
      }
      return next;
    });
  };

  const handleUpdateCartQty = (idx, val) => {
    const num = Number(val);
    setCart((prev) =>
      prev.map((item, i) =>
        i === idx ? { ...item, requested_qty: Number.isFinite(num) && num > 0 ? num : val } : item
      )
    );
  };

  const handleSubmitOrder = async () => {
    if (!selected || cart.length === 0) return;
    if (cart.some((i) => !Number(i.requested_qty) || Number(i.requested_qty) <= 0)) {
      onToast?.("Every item needs a positive quantity.", "warning");
      return;
    }
    setSubmitting(true);
    try {
      await createOrder(token, {
        wholesaler_id: selected.user_id,
        items: cart,
      });
      setCart([]);
      onToast?.(
        `Grocery list sent to ${selected.shop_name}. They will pack and notify you.`,
        "success"
      );
      await Promise.all([loadOrders(), loadInsights()]);
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickReorder = async (order) => {
    const target = wholesalers.find((w) => w.user_id === order.wholesaler_id);
    if (target) await handleSelectWholesaler(target);
    setCart(
      order.items.map((item) => ({
        product_id: item.product_id,
        product_name: item.product_name,
        requested_qty: item.requested_qty,
        unit: item.unit,
      }))
    );
    onToast?.(`Loaded ${order.items.length} items from Order #${order.id} into your draft list.`, "info");
  };

  const handleBuddySendItems = async (items) => {
    if (!selected && wholesalers.length > 0) {
      const target = wholesalers.find((w) => preferredIds.includes(w.user_id)) || wholesalers[0];
      setSelected(target);
      try {
        const cat = await getWholesalerCatalogue(token, target.user_id);
        setCatalogue(cat);
      } catch {
        // ignore
      }
    }
    handleAddReviewedItems(items);
    onNavigateTab?.("order");
  };

  let tabContent;

  // Tab: Separate Homemade Marketplace
  if (activeTab === "homemade") {
    tabContent = (
      <HomemadeMarketplace
        token={token}
        user={user}
        onToast={onToast}
        onOrderChanged={onDataChanged}
      />
    );
  } else if (activeTab === "insights") {
    // Tab: Smart Alerts & Seasonal Insights (Phase 5)
    tabContent = (
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Stock, Expiry & Seasonal Alerts</h3>
          <p className="text-xs text-slate-500">
            Smart restocking reminders derived from your past orders and regional demand patterns.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Reorder Reminders */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-indigo-600" />
              <h4 className="text-sm font-semibold text-slate-900">Reorder Reminders</h4>
            </div>
            {insights.reorderReminders.length === 0 ? (
              <p className="text-xs text-slate-500">Place wholesale orders to build restock tracking.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {insights.reorderReminders.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{item.name}</p>
                      <p className="text-[11px] text-slate-500">
                        Last: {item.lastQty} {item.unit} · {item.daysSince}d ago · {item.wholesalerName}
                      </p>
                    </div>
                    <span
                      className={`whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                        item.dueSoon
                          ? "border-amber-200 bg-amber-50 text-amber-800"
                          : "border-slate-200 bg-slate-50 text-slate-600"
                      }`}
                    >
                      {item.dueSoon ? "Due for reorder" : "Recently ordered"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Expiry Watch */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-amber-600" />
              <h4 className="text-sm font-semibold text-slate-900">Shelf-Life & Expiry Watch</h4>
            </div>
            <div className="space-y-2.5">
              {insights.expiryWatches.map((w) => (
                <div
                  key={w.name}
                  className={`flex items-start gap-3 rounded-lg border p-3 ${
                    w.urgency === "amber"
                      ? "border-amber-200 bg-amber-50/60"
                      : "border-slate-200 bg-slate-50/60"
                  }`}
                >
                  <AlertTriangle
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      w.urgency === "amber" ? "text-amber-600" : "text-slate-500"
                    }`}
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{w.name}</p>
                    <p className="text-[11px] text-slate-600">
                      {w.batch} · {w.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Seasonal Product Recommendations */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-600" />
            <h4 className="text-sm font-semibold text-slate-900">Seasonal Product Recommendations</h4>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {insights.seasonalRecommendations.map((rec) => (
              <div key={rec.name} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <p className="text-xs font-semibold text-slate-900">{rec.name}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{rec.reason}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  } else if (activeTab === "orders") {
    // Tab: Order History
    const filteredOrders =
      orderFilter === "all" ? orders : orders.filter((o) => o.status === orderFilter);

    tabContent = (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{t("nav_orders")}</h3>
            <p className="text-xs text-slate-500">
              Submitted grocery lists and live fulfillment updates. No in-app wholesale pricing is displayed.
            </p>
          </div>
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
            {["all", "placed", "confirmed", "packed", "delivered"].map((s) => (
              <button
                key={s}
                onClick={() => setOrderFilter(s)}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  orderFilter === s
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {s === "all" ? t("filterAll") : translateStatus(s)}
              </button>
            ))}
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={t("noOrdersFound")}
            description={t("noOrdersDesc")}
          />
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((order) => {
              const stepIdx = ORDER_STEPS.indexOf(order.status);
              return (
                <div key={order.id} className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-mono text-sm font-semibold text-slate-900">
                          Order #{order.id}
                        </p>
                        <StatusLabel status={order.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {order.wholesaler_name || `Wholesaler #${order.wholesaler_id}`} · {order.items.length} items · {formatRelativeTime(order.created_at)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleQuickReorder(order)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t("copyToDraft")}
                    </button>
                  </div>

                  {order.status !== "cancelled" && (
                    <div className="mt-4 flex items-center gap-1 overflow-x-auto pb-1">
                      {ORDER_STEPS.map((st, idx) => (
                        <div key={st} className="flex min-w-[82px] flex-1 flex-col gap-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              idx <= stepIdx ? "bg-indigo-600" : "bg-slate-200"
                            }`}
                          />
                          <span
                            className={`text-[10px] ${
                              idx <= stepIdx ? "font-medium text-indigo-700" : "text-slate-400"
                            }`}
                          >
                            {translateStatus(st)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <ul className="mt-4 grid gap-1.5 border-t border-slate-100 pt-3 text-xs text-slate-700 sm:grid-cols-2">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-1.5">
                        <span className="font-medium text-slate-800">{item.product_name}</span>
                        <span className="tabular-nums font-mono text-slate-600">
                          {item.requested_qty} {item.unit}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  } else {
    // Default Tab: Wholesale Ordering Workspace
    const visibleWholesalers = onlyPreferred
      ? wholesalers.filter((w) => preferredIds.includes(w.user_id))
      : wholesalers;

    tabContent = (
      <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Preferred Wholesalers</p>
          <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-slate-900">
            {preferredIds.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Active Orders</p>
          <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-indigo-600">
            {orders.filter((o) => !["delivered", "cancelled"].includes(o.status)).length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Reorder Reminders</p>
          <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-amber-600">
            {insights.reorderReminders.filter((r) => r.dueSoon).length}
          </p>
        </div>
      </div>

      {/* Discover Wholesalers */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{t("discoverWholesalers")}</h3>
            <p className="text-xs text-slate-500">
              Select a wholesaler to browse their active catalogue and submit your grocery list.
            </p>
          </div>
          <button
            onClick={() => setOnlyPreferred((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              onlyPreferred
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${onlyPreferred ? "fill-amber-500 text-amber-500" : ""}`} />
            {t("preferredOnly")} ({preferredIds.length})
          </button>
        </div>

        <form onSubmit={handleSearch} className="mb-4 flex flex-wrap gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              placeholder="Shop name"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-8 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <input
            placeholder="City (e.g., Coimbatore)"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="min-w-[160px] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
          >
            {t("search")}
          </button>
        </form>

        {visibleWholesalers.length === 0 ? (
          <EmptyState
            icon={Store}
            title={t("noWholesalers")}
            description="Try clearing your city filter or turning off Preferred Only."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {visibleWholesalers.map((w) => {
              const isPref = preferredIds.includes(w.user_id);
              const isSelected = selected?.user_id === w.user_id;
              return (
                <div
                  key={w.user_id}
                  onClick={() => handleSelectWholesaler(w)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && handleSelectWholesaler(w)}
                  className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-50/60"
                      : "border-slate-200 bg-white hover:border-indigo-300"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{w.shop_name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {w.city} {w.address ? `· ${w.address}` : ""}
                    </p>
                    {w.description && (
                      <p className="mt-1 line-clamp-1 text-[11px] text-slate-400">
                        {w.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleTogglePreferred(e, w.user_id)}
                    aria-label={isPref ? "Remove from preferred" : "Add to preferred"}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-amber-500"
                  >
                    <Star className={`h-4 w-4 ${isPref ? "fill-amber-500 text-amber-500" : ""}`} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* AI Smart Order + Manual Catalogue Builder */}
      {selected && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              Build Grocery List for {selected.shop_name}
            </h3>
            <button
              onClick={() => setShowAiPanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                showAiPanel
                  ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {showAiPanel ? t("hideAiOrder") : t("openAiOrder")}
            </button>
          </div>

          {showAiPanel && (
            <AiSmartOrderPanel
              wholesalerName={selected.shop_name}
              catalogue={catalogue}
              onAddReviewedItems={handleAddReviewedItems}
              onToast={onToast}
            />
          )}

          {/* Manual Catalogue + Custom Line Item + Cart */}
          <div className="grid gap-5 lg:grid-cols-3">
            <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
              <div className="mb-3">
                <h4 className="text-sm font-semibold text-slate-900">{t("activeCatalogue")}</h4>
                <p className="text-xs text-slate-500">
                  Tap any item to add to your grocery list. Wholesalers confirm and pack without in-app pricing.
                </p>
              </div>

              <div className="mb-5 flex flex-wrap gap-2">
                {catalogue.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No active items listed yet. Add custom grocery items below.
                  </p>
                ) : (
                  catalogue.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => addCatalogueItem(p)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <Plus className="h-3 w-3" />
                      <span>{p.name}</span>
                      <span className="text-slate-400">({p.unit})</span>
                    </button>
                  ))
                )}
              </div>

              <form onSubmit={addCustomToCart} className="grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-4">
                <input
                  placeholder="Type custom item (e.g., Toor Dal)"
                  value={customItem.product_name}
                  onChange={(e) =>
                    setCustomItem({ ...customItem, product_name: e.target.value })
                  }
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:col-span-2 focus:border-indigo-500 focus:outline-none"
                />
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={customItem.requested_qty}
                  onChange={(e) =>
                    setCustomItem({ ...customItem, requested_qty: e.target.value })
                  }
                  className="tabular-nums rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                />
                <div className="flex gap-2">
                  <input
                    placeholder="Unit"
                    value={customItem.unit}
                    onChange={(e) => setCustomItem({ ...customItem, unit: e.target.value })}
                    className="w-20 rounded-lg border border-slate-200 px-2.5 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                  >
                    {t("add")}
                  </button>
                </div>
              </form>
            </section>

            {/* Draft List / Submit Card */}
            <aside className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="text-sm font-semibold text-slate-900">{t("yourGroceryList")}</h4>
                <span className="tabular-nums text-xs text-slate-500">{cart.length} item(s)</span>
              </div>

              {cart.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  {t("emptyCartHint")}
                </p>
              ) : (
                <ul className="mt-3 max-h-72 divide-y divide-slate-100 overflow-y-auto">
                  {cart.map((item, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-slate-800">
                          {item.product_name}
                        </p>
                        <p className="text-[11px] text-slate-400">Unit: {item.unit}</p>
                      </div>
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        value={item.requested_qty}
                        onChange={(e) => handleUpdateCartQty(idx, e.target.value)}
                        className="tabular-nums w-16 rounded border border-slate-200 px-2 py-1 text-right font-mono text-xs focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        onClick={() => setCart(cart.filter((_, i) => i !== idx))}
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <button
                onClick={handleSubmitOrder}
                disabled={cart.length === 0 || submitting}
                className="mt-auto w-full rounded-lg bg-indigo-600 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? "..." : `${t("submitOrder")} · ${selected.shop_name}`}
              </button>
            </aside>
          </div>
        </div>
      )}
    </div>
    );
  }

  return (
    <>
      {tabContent}
      <SmartOrderBuddy
        user={user}
        orders={orders}
        wholesalers={wholesalers}
        preferredIds={preferredIds}
        notifications={notifications}
        recentItems={insights.reorderReminders}
        liftForCartBar={activeTab === "homemade"}
        onSendItemsToList={handleBuddySendItems}
        onToast={onToast}
      />
    </>
  );
}