import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Loader2,
  Lock,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  addProduct,
  aiBusinessAnalyst,
  deleteInternalNote,
  deletePrivateRetailerPrice,
  deleteProduct,
  getInternalNotes,
  getKnownRetailersForWholesaler,
  getMyProducts,
  getMyWholesalerProfile,
  getOrders,
  getPrivateRetailerPrices,
  getWholesalerInsights,
  saveInternalNote,
  savePrivateRetailerPrice,
  saveWholesalerProfile,
  updateOrderStatus,
  updateProduct,
} from "./api";
import { computeDaysUntil, formatRelativeTime } from "./demoStore";
import AutomationCenterPanel from "./components/AutomationCenterPanel";
import HomemadeMarketplace from "./components/HomemadeMarketplace";
import { EmptyState, StatusLabel } from "./components/UiPrimitives";
import { useLanguage } from "./i18n";

const ORDER_STATUSES = [
  "placed",
  "confirmed",
  "packed",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const ANALYST_PROMPTS = [
  "Which products are running low and need restocking first?",
  "Summarize my top-requested items and most frequent retailers.",
  "Which items are nearing expiry in the next 30 days?",
  "Give me 3 action steps to prepare for next week's orders.",
];

export default function WholesalerDashboard({ token, user, activeTab, onToast, onDataChanged }) {
  const { lang, t, translateStatus } = useLanguage();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [profile, setProfile] = useState({
    shop_name: "",
    city: "",
    address: "",
    pincode: "",
    description: "",
  });
  const [insights, setInsights] = useState(null);
  const [privatePrices, setPrivatePrices] = useState([]);
  const [internalNotes, setInternalNotes] = useState([]);
  const [retailers, setRetailers] = useState([]);

  // Inventory form
  const [editingProdId, setEditingProdId] = useState(null);
  const [productForm, setProductForm] = useState({
    name: "",
    unit: "kg",
    category: "Grains & Rice",
    stock_qty: 50,
    reorder_level: 15,
    expiry_date: "",
  });

  // Private record forms
  const [priceForm, setPriceForm] = useState({ retailer_id: "", product_id: "", unit_price: "" });
  const [noteForm, setNoteForm] = useState({
    order_id: "",
    retailer_name: "",
    amount_inr: "",
    payment_status: "Pending Settlement",
    note: "",
  });

  // Order filter
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");

  // AI Business Analyst chat
  const [analystHistory, setAnalystHistory] = useState([]);
  const [analystInput, setAnalystInput] = useState("");
  const [analystLoading, setAnalystLoading] = useState(false);

  const loadData = async () => {
    try {
      const [prods, ords, prof, ins, pPrices, iNotes, retList] = await Promise.all([
        getMyProducts(token),
        getOrders(token),
        getMyWholesalerProfile(token),
        getWholesalerInsights(token),
        getPrivateRetailerPrices(token),
        getInternalNotes(token),
        getKnownRetailersForWholesaler(token),
      ]);
      setProducts(prods);
      setOrders(ords);
      setProfile(prof);
      setInsights(ins);
      setPrivatePrices(pPrices);
      setInternalNotes(iNotes);
      setRetailers(retList);
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await saveWholesalerProfile(token, profile);
      onToast?.("Shop profile saved. Retailers can now discover your shop.", "success");
      loadData();
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      if (editingProdId) {
        await updateProduct(token, editingProdId, {
          ...productForm,
          stock_qty: Number(productForm.stock_qty),
          reorder_level: Number(productForm.reorder_level),
          expiry_date: productForm.expiry_date || null,
        });
        onToast?.("Product updated.", "success");
      } else {
        await addProduct(token, {
          ...productForm,
          stock_qty: Number(productForm.stock_qty),
          reorder_level: Number(productForm.reorder_level),
          expiry_date: productForm.expiry_date || null,
        });
        onToast?.("Product added to catalogue.", "success");
      }
      setEditingProdId(null);
      setProductForm({
        name: "",
        unit: "kg",
        category: "Grains & Rice",
        stock_qty: 50,
        reorder_level: 15,
        expiry_date: "",
      });
      await loadData();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const startEditProduct = (p) => {
    setEditingProdId(p.id);
    setProductForm({
      name: p.name,
      unit: p.unit,
      category: p.category || "General",
      stock_qty: p.stock_qty,
      reorder_level: p.reorder_level,
      expiry_date: p.expiry_date || "",
    });
  };

  const handleAdjustStock = async (product, delta) => {
    try {
      const nextStock = Math.max(0, Number(product.stock_qty) + delta);
      await updateProduct(token, product.id, { stock_qty: nextStock });
      await loadData();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const handleToggleProductActive = async (product) => {
    try {
      await updateProduct(token, product.id, { is_active: !product.is_active });
      await loadData();
      onToast?.(
        `${product.name} ${!product.is_active ? "activated" : "hidden"} from retailer catalogue.`,
        "info"
      );
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const handleDeleteProduct = async (productId) => {
    try {
      await deleteProduct(token, productId);
      onToast?.("Product deleted.", "info");
      await loadData();
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const handleStatusChange = async (orderId, status) => {
    try {
      await updateOrderStatus(token, orderId, status);
      onToast?.(
        `Order #${orderId} updated to ${status.replaceAll("_", " ")} and retailer notified automatically.`,
        "success"
      );
      await loadData();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const handleSavePrivatePrice = async (e) => {
    e.preventDefault();
    try {
      await savePrivateRetailerPrice(token, priceForm);
      setPriceForm({ retailer_id: "", product_id: "", unit_price: "" });
      onToast?.("Private retailer rate saved (visible only to you).", "success");
      loadData();
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    try {
      await saveInternalNote(token, noteForm);
      setNoteForm({
        order_id: "",
        retailer_name: "",
        amount_inr: "",
        payment_status: "Pending Settlement",
        note: "",
      });
      onToast?.("Internal billing note saved.", "success");
      loadData();
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const askAnalyst = async (questionText) => {
    const q = questionText.trim();
    if (!q) return;
    setAnalystInput("");
    const nextHistory = [...analystHistory, { role: "user", text: q }];
    setAnalystHistory(nextHistory);
    setAnalystLoading(true);
    try {
      const storeContext = {
        shop_name: profile.shop_name,
        city: profile.city,
        kpis: insights?.kpis,
        low_stock: insights?.lowStock?.map((p) => ({
          name: p.name,
          stock_qty: p.stock_qty,
          reorder_level: p.reorder_level,
          unit: p.unit,
        })),
        expiring_soon: insights?.expiringSoon?.map((p) => ({
          name: p.name,
          expiry_date: p.expiry_date,
          days_left: p.days_left,
          stock_qty: p.stock_qty,
          unit: p.unit,
        })),
        top_products: insights?.topProducts,
        frequent_retailers: insights?.frequentRetailers,
        recent_orders: orders.slice(0, 10).map((o) => ({
          id: o.id,
          retailer: o.retailer_name,
          status: o.status,
          items_count: o.items.length,
          items: o.items.map((i) => `${i.product_name} (${i.requested_qty} ${i.unit})`),
        })),
      };
      const { answer } = await aiBusinessAnalyst({
        question: q,
        storeContext,
        history: analystHistory,
        language: lang,
      });
      setAnalystHistory([...nextHistory, { role: "assistant", text: answer }]);
    } catch (err) {
      onToast?.(err.message, "error");
    } finally {
      setAnalystLoading(false);
    }
  };

  // Separate Homemade Marketplace (Buyer View)
  if (activeTab === "homemade") {
    return (
      <HomemadeMarketplace
        token={token}
        user={user}
        onToast={onToast}
        onOrderChanged={onDataChanged}
      />
    );
  }

  // Automations Tab (Phase 6)
  if (activeTab === "automations") {
    return <AutomationCenterPanel token={token} onToast={onToast} />;
  }

  // AI Business Analyst Tab (Phase 6)
  if (activeTab === "analyst") {
    return (
      <div className="space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <h3 className="text-base font-semibold text-slate-900">AI Business Analyst</h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Ask questions about your orders, replenishment priorities, slow-moving stock, and expiry risks. Grounded strictly in your store&apos;s own data.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {ANALYST_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                onClick={() => askAnalyst(prompt)}
                disabled={analystLoading}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="mt-4 h-80 space-y-3 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-4">
            {analystHistory.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400">
                <BarChart3 className="mb-2 h-6 w-6 text-slate-300" />
                <p>Click a quick prompt above or ask your own question below.</p>
              </div>
            ) : (
              analystHistory.map((msg, i) => (
                <div
                  key={i}
                  className={`rounded-xl px-4 py-2.5 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "ml-auto max-w-[80%] bg-indigo-600 text-white"
                      : "mr-auto max-w-[92%] whitespace-pre-wrap border border-slate-200 bg-white text-slate-800"
                  }`}
                >
                  {msg.text}
                </div>
              ))
            )}
            {analystLoading && (
              <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                Analyzing your inventory & orders...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askAnalyst(analystInput);
            }}
            className="mt-3 flex gap-2"
          >
            <input
              value={analystInput}
              onChange={(e) => setAnalystInput(e.target.value)}
              placeholder="Ask about stockouts, top products, or upcoming dispatch demand..."
              className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={analystLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Ask Gemini
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Alerts & Analytics Tab (Phase 5)
  if (activeTab === "analytics") {
    const kpis = insights?.kpis || {
      totalOrders: 0,
      pendingOrders: 0,
      packedOrDelivered: 0,
      lowStockCount: 0,
      expiringSoonCount: 0,
    };

    return (
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Total Orders</p>
            <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-slate-900">
              {kpis.totalOrders}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Pending Dispatch</p>
            <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-indigo-600">
              {kpis.pendingOrders}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Packed / Delivered</p>
            <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-emerald-600">
              {kpis.packedOrDelivered}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Low-Stock Alerts</p>
            <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-red-600">
              {kpis.lowStockCount}
            </p>
          </div>
        </div>

        {/* Low Stock & Expiry Alerts Panel */}
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <h4 className="text-sm font-semibold text-slate-900">Low-Stock Replenishment Alerts</h4>
            </div>
            {(insights?.lowStock || []).length === 0 ? (
              <p className="text-xs text-emerald-700">All products are above reorder threshold.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {insights.lowStock.map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{p.name}</p>
                      <p className="text-[11px] text-slate-500">
                        Reorder threshold: {p.reorder_level} {p.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums font-mono font-semibold text-red-600">
                        {p.stock_qty} {p.unit}
                      </span>
                      <button
                        onClick={() => handleAdjustStock(p, 25)}
                        className="rounded border border-slate-200 px-2 py-1 text-[11px] font-medium hover:bg-slate-50"
                      >
                        +25
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <h4 className="text-sm font-semibold text-slate-900">Expiry Alerts (Next 30 Days)</h4>
            </div>
            {(insights?.expiringSoon || []).length === 0 ? (
              <p className="text-xs text-emerald-700">No batches expiring within 30 days.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {insights.expiringSoon.map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{p.name}</p>
                      <p className="text-[11px] text-slate-500">
                        Expiry: {p.expiry_date} · Stock: {p.stock_qty} {p.unit}
                      </p>
                    </div>
                    <span
                      className={`tabular-nums rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                        p.days_left <= 10
                          ? "border-red-200 bg-red-50 text-red-700"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {p.days_left <= 0 ? "Expired" : `${p.days_left}d left`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Charts */}
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h4 className="mb-3 text-sm font-semibold text-slate-900">14-Day Order Trend</h4>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={insights?.orderTrend || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#64748b" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#64748b" }} />
                  <Tooltip />
                  <Bar dataKey="orders" name="Orders" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h4 className="mb-3 text-sm font-semibold text-slate-900">Top-Requested Products (Qty)</h4>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={insights?.topProducts || []} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" tick={{ fontSize: 10, fill: "#64748b" }} />
                  <YAxis dataKey="name" type="category" width={115} tick={{ fontSize: 10, fill: "#334155" }} />
                  <Tooltip />
                  <Bar dataKey="qty" name="Requested Qty" fill="#059669" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Frequent Retailers */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <h4 className="text-sm font-semibold text-slate-900">Frequent Retailers</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Retailer Shop</th>
                  <th className="px-4 py-2.5 text-right font-medium">Orders</th>
                  <th className="px-5 py-2.5 text-right font-medium">Total Line Items</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(insights?.frequentRetailers || []).map((r) => (
                  <tr key={r.name}>
                    <td className="px-5 py-3 font-medium text-slate-800">{r.name}</td>
                    <td className="tabular-nums px-4 py-3 text-right font-mono">{r.orders}</td>
                    <td className="tabular-nums px-5 py-3 text-right font-mono">{r.items}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  // Private Records Tab (Phase 4 — STRICTLY Wholesaler-only!)
  if (activeTab === "private") {
    return (
      <div className="space-y-6">
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-900 p-4 text-white">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="text-sm font-semibold">Private Wholesaler Records</p>
            <p className="text-xs text-slate-300">
              Strictly isolated to {profile.shop_name || "your account"}. Retailers and other wholesalers can never view these negotiated rates or offline billing notes.
            </p>
          </div>
        </div>

        {/* Private Retailer Rate Book */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h4 className="mb-3 text-sm font-semibold text-slate-900">
            Private Retailer Rate Book (retailer_prices)
          </h4>
          <form onSubmit={handleSavePrivatePrice} className="mb-4 grid gap-2 sm:grid-cols-4">
            <select
              required
              value={priceForm.retailer_id}
              onChange={(e) => setPriceForm({ ...priceForm, retailer_id: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Select Retailer...</option>
              {retailers.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <select
              required
              value={priceForm.product_id}
              onChange={(e) => setPriceForm({ ...priceForm, product_id: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Select Product...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.unit})
                </option>
              ))}
            </select>
            <input
              required
              type="number"
              min="1"
              placeholder="Private Unit Price (₹)"
              value={priceForm.unit_price}
              onChange={(e) => setPriceForm({ ...priceForm, unit_price: e.target.value })}
              className="tabular-nums rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
            >
              Save Private Rate
            </button>
          </form>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Retailer</th>
                  <th className="px-4 py-2 font-medium">Product</th>
                  <th className="px-4 py-2 text-right font-medium">Private Rate</th>
                  <th className="w-12 px-2 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {privatePrices.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                      No private rate entries yet.
                    </td>
                  </tr>
                ) : (
                  privatePrices.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-2.5 font-medium text-slate-800">{row.retailer_name}</td>
                      <td className="px-4 py-2.5 text-slate-600">{row.product_name}</td>
                      <td className="tabular-nums px-4 py-2.5 text-right font-mono font-semibold text-slate-900">
                        ₹{row.unit_price} / {row.unit}
                      </td>
                      <td className="px-2 py-2.5 text-right">
                        <button
                          onClick={async () => {
                            await deletePrivateRetailerPrice(token, row.id);
                            loadData();
                          }}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Internal Billing Notes & Transaction History */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h4 className="mb-3 text-sm font-semibold text-slate-900">
            Internal Billing Notes & Offline Settlement Log
          </h4>
          <form onSubmit={handleSaveNote} className="mb-4 grid gap-2 sm:grid-cols-4">
            <input
              placeholder="Retailer name"
              value={noteForm.retailer_name}
              onChange={(e) => setNoteForm({ ...noteForm, retailer_name: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <input
              placeholder="Order # (optional)"
              value={noteForm.order_id}
              onChange={(e) => setNoteForm({ ...noteForm, order_id: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="number"
              placeholder="Internal amount (₹)"
              value={noteForm.amount_inr}
              onChange={(e) => setNoteForm({ ...noteForm, amount_inr: e.target.value })}
              className="tabular-nums rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <select
              value={noteForm.payment_status}
              onChange={(e) => setNoteForm({ ...noteForm, payment_status: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            >
              <option>Pending Settlement</option>
              <option>Offline Settled (Cash)</option>
              <option>Offline Settled (NEFT)</option>
              <option>Offline Settled (UPI)</option>
            </select>
            <input
              required
              placeholder="Private dispatch / Tally billing note..."
              value={noteForm.note}
              onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:col-span-3 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Log Note
            </button>
          </form>

          <div className="divide-y divide-slate-100">
            {internalNotes.map((n) => (
              <div key={n.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">
                    {n.retailer_name} {n.order_id ? `· Order #${n.order_id}` : ""}
                  </p>
                  <p className="mt-0.5 text-slate-600">{n.note}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {n.payment_status} · {formatRelativeTime(n.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {n.amount_inr && (
                    <span className="tabular-nums font-mono font-semibold text-slate-900">
                      ₹{n.amount_inr}
                    </span>
                  )}
                  <button
                    onClick={async () => {
                      await deleteInternalNote(token, n.id);
                      loadData();
                    }}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // Catalogue & Inventory Tab
  if (activeTab === "inventory") {
    return (
      <div className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {editingProdId ? "Edit Catalogue Product" : "Add Catalogue Product"}
            </h3>
            {editingProdId && (
              <button
                onClick={() => {
                  setEditingProdId(null);
                  setProductForm({
                    name: "",
                    unit: "kg",
                    category: "Grains & Rice",
                    stock_qty: 50,
                    reorder_level: 15,
                    expiry_date: "",
                  });
                }}
                className="text-xs text-slate-500 hover:text-slate-900"
              >
                Cancel Edit
              </button>
            )}
          </div>
          <form onSubmit={handleSaveProduct} className="grid gap-2.5 sm:grid-cols-6">
            <input
              required
              placeholder="Product name (e.g., Ponni Rice)"
              value={productForm.name}
              onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs sm:col-span-2 focus:border-indigo-500 focus:outline-none"
            />
            <input
              required
              placeholder="Unit (kg, litre, packet)"
              value={productForm.unit}
              onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <input
              placeholder="Category"
              value={productForm.category}
              onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="number"
              min="0"
              placeholder="Stock qty"
              value={productForm.stock_qty}
              onChange={(e) => setProductForm({ ...productForm, stock_qty: e.target.value })}
              className="tabular-nums rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="number"
              min="0"
              placeholder="Reorder level"
              value={productForm.reorder_level}
              onChange={(e) => setProductForm({ ...productForm, reorder_level: e.target.value })}
              className="tabular-nums rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex items-center gap-2 sm:col-span-3">
              <label className="whitespace-nowrap text-xs text-slate-500">Expiry (optional):</label>
              <input
                type="date"
                value={productForm.expiry_date}
                onChange={(e) => setProductForm({ ...productForm, expiry_date: e.target.value })}
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                {editingProdId ? "Update Product" : "Add Product"}
              </button>
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-3 py-3 font-medium">Category</th>
                  <th className="px-3 py-3 font-medium">Stock / Reorder</th>
                  <th className="px-3 py-3 font-medium">Expiry</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Quick Adjust</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => {
                  const isLow = p.stock_qty <= p.reorder_level;
                  const daysLeft = computeDaysUntil(p.expiry_date);
                  const expSoon = daysLeft !== null && daysLeft <= 30;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                      <td className="px-3 py-3 text-slate-500">{p.category}</td>
                      <td className="px-3 py-3">
                        <span className={`tabular-nums font-mono font-semibold ${isLow ? "text-red-600" : "text-slate-900"}`}>
                          {p.stock_qty} {p.unit}
                        </span>
                        <span className="ml-1.5 text-[11px] text-slate-400">
                          (min {p.reorder_level})
                        </span>
                        {isLow && (
                          <span className="ml-2 rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-700">
                            Low
                          </span>
                        )}
                      </td>
                      <td className="tabular-nums px-3 py-3">
                        {p.expiry_date ? (
                          <span className={expSoon ? "font-medium text-amber-700" : "text-slate-600"}>
                            {p.expiry_date} {expSoon ? `(${daysLeft}d)` : ""}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <button
                          onClick={() => handleToggleProductActive(p)}
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                            p.is_active
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-slate-100 text-slate-500"
                          }`}
                        >
                          {p.is_active ? "Active" : "Hidden"}
                        </button>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleAdjustStock(p, -5)}
                            className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium hover:bg-slate-50"
                          >
                            -5
                          </button>
                          <button
                            onClick={() => handleAdjustStock(p, 10)}
                            className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium hover:bg-slate-50"
                          >
                            +10
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => startEditProduct(p)}
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id)}
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  // Shop Profile Tab
  if (activeTab === "profile") {
    return (
      <section className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="mb-1 text-base font-semibold text-slate-900">Wholesaler Shop Profile</h3>
        <p className="mb-4 text-xs text-slate-500">
          Retailers discover your shop by name and city.
        </p>
        <form onSubmit={handleSaveProfile} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Shop Name</label>
            <input
              required
              value={profile.shop_name}
              onChange={(e) => setProfile({ ...profile, shop_name: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
            <input
              required
              value={profile.city}
              onChange={(e) => setProfile({ ...profile, city: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Address</label>
            <input
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Pincode</label>
            <input
              value={profile.pincode}
              onChange={(e) => setProfile({ ...profile, pincode: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
            <textarea
              rows={2}
              value={profile.description || ""}
              onChange={(e) => setProfile({ ...profile, description: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Save Shop Profile
            </button>
          </div>
        </form>
      </section>
    );
  }

  // Default Tab: Incoming Retailer Orders
  const filteredOrders =
    orderStatusFilter === "all"
      ? orders
      : orders.filter((o) => o.status === orderStatusFilter);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Incoming Orders</p>
          <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-slate-900">
            {orders.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Awaiting Packing</p>
          <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-indigo-600">
            {orders.filter((o) => ["placed", "confirmed"].includes(o.status)).length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Low-Stock SKUs</p>
          <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-red-600">
            {insights?.kpis?.lowStockCount || 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Expiring Soon</p>
          <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-amber-600">
            {insights?.kpis?.expiringSoonCount || 0}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Incoming Retailer Orders</h3>
          <p className="text-xs text-slate-500">
            Review grocery lists, pack items, and click Mark Packed & Notify to alert retailers immediately.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
          {["all", "placed", "confirmed", "packed", "delivered"].map((s) => (
            <button
              key={s}
              onClick={() => setOrderStatusFilter(s)}
              className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${
                orderStatusFilter === s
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
          title="No orders in this view"
          description="Incoming retailer grocery lists will appear here."
        />
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => (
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
                    {order.retailer_name || `Retailer #${order.retailer_id}`} · {order.items.length} items · {formatRelativeTime(order.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(order.status === "placed" || order.status === "confirmed") && (
                    <button
                      onClick={() => handleStatusChange(order.id, "packed")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t("markPackedNotify")}
                    </button>
                  )}
                  <select
                    value={order.status}
                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {translateStatus(s)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <ul className="mt-4 grid gap-1.5 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-md bg-slate-50 px-3 py-1.5"
                  >
                    <span className="font-medium text-slate-800">{item.product_name}</span>
                    <span className="tabular-nums font-mono text-slate-600">
                      {item.requested_qty} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}