import { useEffect, useState } from "react";
import {
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { createHomemadeOrder, getHomemadeCatalogue, getHomemadeOrders } from "../api";
import { formatRelativeTime } from "../demoStore";
import { EmptyState, SafeImage, StatusLabel } from "./UiPrimitives";

const CATEGORIES = ["All", "Savories", "Pickles", "Sweets"];
const STATUS_FLOW = ["Placed", "Accepted", "Preparing", "Out for Delivery", "Delivered"];

export default function HomemadeMarketplace({ token, user, onToast, onOrderChanged }) {
  const [view, setView] = useState("browse"); // browse | orders
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState([]); // [{ product, qty }]
  const [sellerSwitchPrompt, setSellerSwitchPrompt] = useState(null); // product waiting to replace cart
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [fulfillmentType, setFulfillmentType] = useState("Delivery");
  const [address, setAddress] = useState(user?.city || "Coimbatore");
  const [paymentMethod, setPaymentMethod] = useState("Direct UPI on Delivery");
  const [submitting, setSubmitting] = useState(false);

  const loadMarketplace = async () => {
    try {
      const [prods, ords] = await Promise.all([
        getHomemadeCatalogue(),
        getHomemadeOrders(token),
      ]);
      setProducts(prods);
      setOrders(ords);
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  useEffect(() => {
    loadMarketplace();
  }, [token]);

  const activeCartSeller = cart.length > 0 ? cart[0].product : null;
  const cartTotalQty = cart.reduce((sum, entry) => sum + entry.qty, 0);
  const cartSubtotal = cart.reduce(
    (sum, entry) => sum + Number(entry.product.price_inr) * entry.qty,
    0
  );

  const getQtyInCart = (productId) => {
    const found = cart.find((c) => c.product.id === productId);
    return found ? found.qty : 0;
  };

  const addItem = (product) => {
    if (activeCartSeller && activeCartSeller.seller_id !== product.seller_id) {
      setSellerSwitchPrompt(product);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const decrementItem = (productId) => {
    setCart((prev) =>
      prev
        .map((c) => (c.product.id === productId ? { ...c, qty: c.qty - 1 } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const confirmSellerSwitch = () => {
    if (!sellerSwitchPrompt) return;
    setCart([{ product: sellerSwitchPrompt, qty: 1 }]);
    setSellerSwitchPrompt(null);
    onToast?.(
      `Cart cleared and switched to ${sellerSwitchPrompt.seller_name}.`,
      "info"
    );
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (fulfillmentType === "Delivery" && !address.trim()) {
      onToast?.("Please enter a delivery address.", "warning");
      return;
    }
    setSubmitting(true);
    try {
      const seller = cart[0].product;
      await createHomemadeOrder(token, {
        seller_id: seller.seller_id,
        fulfillment_type: fulfillmentType,
        delivery_address: address,
        payment_method: paymentMethod,
        items: cart.map((c) => ({
          product_id: c.product.id,
          name: c.product.name,
          pack_size: c.product.pack_size,
          qty: c.qty,
          price_inr: c.product.price_inr,
        })),
      });
      setCart([]);
      setCheckoutOpen(false);
      onToast?.(
        `Direct order placed with ${seller.seller_name}!`,
        "success"
      );
      await loadMarketplace();
      onOrderChanged?.();
      setView("orders");
    } catch (err) {
      onToast?.(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    if (category !== "All" && p.category !== category) return false;
    if (
      search.trim() &&
      !p.name.toLowerCase().includes(search.toLowerCase()) &&
      !p.seller_name.toLowerCase().includes(search.toLowerCase()) &&
      !p.description.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-20">
      {/* Header Banner — Separate Store Notice */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <p className="text-xs font-medium text-indigo-600">
            Separate Marketplace · Fixed Public Prices
          </p>
          <h3 className="mt-0.5 text-lg font-semibold text-slate-900">
            Homemade Products Store
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Fresh small-batch snacks, pickles, and sweets from local makers. Orders here are separate from wholesale grocery lists.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            onClick={() => setView("browse")}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${
              view === "browse"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Browse Items
          </button>
          <button
            onClick={() => setView("orders")}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${
              view === "orders"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            My Homemade Orders ({orders.length})
          </button>
        </div>
      </div>

      {view === "browse" ? (
        <>
          {/* Filter Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search murukku, pickle, seller..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    category === cat
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <EmptyState
              icon={Store}
              title="No homemade items match your filter"
              description="Try clearing the search or choosing another category."
              actionLabel="Reset Filters"
              onAction={() => {
                setSearch("");
                setCategory("All");
              }}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => {
                const qty = getQtyInCart(product.id);
                return (
                  <article
                    key={product.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                      <SafeImage
                        src={product.image_url}
                        alt={product.name}
                        fallbackLabel={product.name}
                        className="h-full w-full object-cover transition duration-300 hover:scale-[1.03]"
                      />
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <span>{product.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{product.pack_size}</span>
                      </div>

                      <h4 className="mt-1 text-sm font-semibold text-slate-900">
                        {product.name}
                      </h4>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {product.description}
                      </p>

                      <div className="mt-3 flex items-center gap-1 text-[11px] text-slate-500">
                        <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">
                          {product.seller_name} · {product.seller_location}
                        </span>
                      </div>

                      <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3">
                        <span className="tabular-nums font-mono text-base font-semibold text-slate-900">
                          ₹{product.price_inr}
                        </span>

                        {qty === 0 ? (
                          <button
                            onClick={() => addItem(product)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-600 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </button>
                        ) : (
                          <div className="inline-flex items-center rounded-lg bg-emerald-600 text-white">
                            <button
                              onClick={() => decrementItem(product.id)}
                              aria-label={`Decrease quantity of ${product.name}`}
                              className="px-2.5 py-1.5 transition hover:bg-emerald-700 rounded-l-lg"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="tabular-nums min-w-7 text-center text-xs font-semibold">
                              {qty}
                            </span>
                            <button
                              onClick={() => addItem(product)}
                              aria-label={`Increase quantity of ${product.name}`}
                              className="px-2.5 py-1.5 transition hover:bg-emerald-700 rounded-r-lg"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Separate Order History & Live Status Tracker */
        <div className="space-y-4">
          {orders.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title="No homemade orders yet"
              description="Direct orders placed from local homemade kitchens will appear here."
              actionLabel="Browse Homemade Store"
              onAction={() => setView("browse")}
            />
          ) : (
            orders.map((order) => {
              const currentIdx = STATUS_FLOW.indexOf(order.status);
              return (
                <div
                  key={order.id}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-mono text-sm font-semibold text-slate-900">
                          HM-#{order.id}
                        </p>
                        <StatusLabel status={order.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {order.seller_name} · {order.fulfillment_type} · {order.payment_method} · {formatRelativeTime(order.created_at)}
                      </p>
                    </div>
                    <p className="tabular-nums font-mono text-base font-semibold text-slate-900">
                      ₹{order.total_amount}
                    </p>
                  </div>

                  {/* Step progress bar */}
                  {order.status !== "Cancelled" && (
                    <div className="mt-4 flex items-center gap-1 overflow-x-auto pb-1">
                      {STATUS_FLOW.map((step, idx) => {
                        const completed =
                          order.status === "Ready for Pickup"
                            ? idx <= 3
                            : idx <= currentIdx;
                        return (
                          <div key={step} className="flex min-w-[90px] flex-1 flex-col gap-1">
                            <div
                              className={`h-1.5 rounded-full ${
                                completed ? "bg-emerald-500" : "bg-slate-200"
                              }`}
                            />
                            <span
                              className={`text-[10px] ${
                                completed ? "font-medium text-emerald-700" : "text-slate-400"
                              }`}
                            >
                              {step === "Out for Delivery" && order.fulfillment_type === "Pickup"
                                ? "Ready for Pickup"
                                : step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100 text-xs">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="flex items-center justify-between py-2">
                        <span className="text-slate-700">
                          {item.name} ({item.pack_size}) × {item.qty}
                        </span>
                        <span className="tabular-nums font-mono text-slate-900">
                          ₹{item.price_inr * item.qty}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Address: {order.delivery_address}
                  </p>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Floating Bottom Cart Bar (Blinkit-style) */}
      {cart.length > 0 && view === "browse" && (
        <div className="fixed inset-x-4 bottom-4 z-30 mx-auto max-w-2xl">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-emerald-700 bg-emerald-600 px-4 py-3 text-white shadow-xl">
            <div className="min-w-0">
              <p className="tabular-nums text-xs font-semibold">
                {cartTotalQty} item{cartTotalQty === 1 ? "" : "s"} · ₹{cartSubtotal}
              </p>
              <p className="truncate text-[11px] text-emerald-100">
                Single-seller cart: {activeCartSeller?.seller_name}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={() => setCart([])}
                title="Clear cart"
                className="rounded-lg bg-emerald-700/70 p-2 text-emerald-50 hover:bg-emerald-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setCheckoutOpen(true)}
                className="whitespace-nowrap rounded-lg bg-white px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                View Cart & Checkout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Single-Seller Cart Switch Confirmation Modal */}
      {sellerSwitchPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h4 className="text-sm font-semibold text-slate-900">Replace cart item?</h4>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Each homemade checkout supports one seller at a time. Your cart currently has items from{" "}
              <span className="font-semibold text-slate-900">
                {activeCartSeller?.seller_name}
              </span>
              . Clear it to add from{" "}
              <span className="font-semibold text-slate-900">
                {sellerSwitchPrompt.seller_name}
              </span>
              ?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setSellerSwitchPrompt(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Keep Current Cart
              </button>
              <button
                onClick={confirmSellerSwitch}
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Clear & Switch Seller
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-base font-semibold text-slate-900">Homemade Checkout</h4>
                <p className="text-xs text-slate-500">
                  Direct order to {activeCartSeller?.seller_name}
                </p>
              </div>
              <button
                onClick={() => setCheckoutOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCheckout} className="mt-4 space-y-4">
              <ul className="max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 px-3 text-xs">
                {cart.map((c) => (
                  <li key={c.product.id} className="flex items-center justify-between py-2">
                    <span className="text-slate-800">
                      {c.product.name} × {c.qty}
                    </span>
                    <span className="tabular-nums font-mono font-medium">
                      ₹{c.product.price_inr * c.qty}
                    </span>
                  </li>
                ))}
              </ul>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Fulfillment Option
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {["Delivery", "Pickup"].map((opt) => (
                    <button
                      type="button"
                      key={opt}
                      onClick={() => setFulfillmentType(opt)}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                        fulfillmentType === opt
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {fulfillmentType === "Delivery" && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Delivery Address
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street, area, Coimbatore..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Payment Method
                </label>
                <div className="space-y-2">
                  {["Direct UPI on Delivery", "Cash on Delivery"].map((pm) => (
                    <label
                      key={pm}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                        paymentMethod === pm
                          ? "border-indigo-500 bg-indigo-50 text-indigo-900"
                          : "border-slate-200 text-slate-700"
                      }`}
                    >
                      <input
                        type="radio"
                        checked={paymentMethod === pm}
                        onChange={() => setPaymentMethod(pm)}
                      />
                      <span>{pm}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <div>
                  <p className="text-[11px] text-slate-500">Order Total</p>
                  <p className="tabular-nums font-mono text-lg font-semibold text-slate-900">
                    ₹{cartSubtotal}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {submitting ? "Placing Order..." : "Place Direct Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
