import { useEffect, useState } from "react";
import {
  createOrder,
  discoverWholesalers,
  getNotifications,
  getOrders,
  getWholesalerCatalogue,
  markNotificationRead,
} from "./api";

export default function RetailerDashboard({ token }) {
  const [city, setCity] = useState("");
  const [query, setQuery] = useState("");
  const [wholesalers, setWholesalers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [catalogue, setCatalogue] = useState([]);
  const [orders, setOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [cart, setCart] = useState([]);
  const [customItem, setCustomItem] = useState({
    product_name: "",
    requested_qty: 1,
    unit: "kg",
  });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadOrders = () =>
    getOrders(token)
      .then(setOrders)
      .catch((err) => setError(err.message));

  const loadNotifications = () =>
    getNotifications(token)
      .then(setNotifications)
      .catch((err) => setError(err.message));

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    setError("");
    try {
      const results = await discoverWholesalers(token, { city, q: query });
      setWholesalers(results);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    handleSearch();
    loadOrders();
    loadNotifications();
  }, [token]);

  const handleMarkRead = async (notificationId) => {
    try {
      await markNotificationRead(token, notificationId);
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === notificationId ? { ...item, is_read: true } : item
        )
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSelectWholesaler = async (wholesaler) => {
    setSelected(wholesaler);
    setCart([]);
    setNotice("");
    try {
      const items = await getWholesalerCatalogue(token, wholesaler.user_id);
      setCatalogue(items);
    } catch (err) {
      setError(err.message);
    }
  };

  const addCatalogueItem = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product_id === product.id
            ? { ...i, requested_qty: i.requested_qty + 1 }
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
    setCart((prev) => [
      ...prev,
      {
        product_id: null,
        product_name: customItem.product_name.trim(),
        requested_qty: Number(customItem.requested_qty),
        unit: customItem.unit.trim() || "kg",
      },
    ]);
    setCustomItem({ product_name: "", requested_qty: 1, unit: "kg" });
  };

  const handleSubmitOrder = async () => {
    if (!selected || cart.length === 0) return;
    setError("");
    setNotice("");
    try {
      await createOrder(token, {
        wholesaler_id: selected.user_id,
        items: cart,
      });
      setCart([]);
      setNotice(`Order submitted to ${selected.shop_name}!`);
      loadOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}
      {notice && (
        <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>
      )}

      {/* Notifications */}
      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Notifications</h3>
          <button
            onClick={loadNotifications}
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            Refresh
          </button>
        </div>
        {notifications.length === 0 ? (
          <p className="text-sm text-slate-500">No updates yet.</p>
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`flex items-center justify-between rounded-lg border p-3 text-sm ${
                  n.is_read
                    ? "bg-slate-50 text-slate-500"
                    : "border-indigo-200 bg-indigo-50"
                }`}
              >
                <div>
                  <p className="font-semibold">{n.title}</p>
                  <p>{n.message}</p>
                </div>
                {!n.is_read && (
                  <button
                    onClick={() => handleMarkRead(n.id)}
                    className="rounded border bg-white px-2.5 py-1 text-xs hover:bg-slate-100"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Discover Wholesalers */}
      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-lg font-semibold">Discover Wholesalers</h3>
        <form onSubmit={handleSearch} className="mb-4 flex flex-wrap gap-3">
          <input
            placeholder="Shop name"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 rounded-lg border px-3 py-2 text-sm"
          />
          <input
            placeholder="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="flex-1 rounded-lg border px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Search
          </button>
        </form>

        {wholesalers.length === 0 ? (
          <p className="text-sm text-slate-500">
            No wholesalers found yet. Save a shop profile from a Wholesaler account first.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {wholesalers.map((w) => (
              <button
                key={w.user_id}
                onClick={() => handleSelectWholesaler(w)}
                className={`rounded-lg border p-4 text-left transition ${
                  selected?.user_id === w.user_id
                    ? "border-indigo-500 bg-indigo-50"
                    : "hover:border-indigo-300"
                }`}
              >
                <p className="font-semibold">{w.shop_name}</p>
                <p className="text-xs text-slate-500">
                  {w.city} {w.address && `• ${w.address}`}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Build Grocery List */}
      {selected && (
        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-lg font-semibold">
            Order from {selected.shop_name}
          </h3>

          <div className="mb-4 flex flex-wrap gap-2">
            {catalogue.length === 0 ? (
              <p className="text-sm text-slate-500">
                This wholesaler has not added products yet. You can still type items below.
              </p>
            ) : (
              catalogue.map((p) => (
                <button
                  key={p.id}
                  onClick={() => addCatalogueItem(p)}
                  className="rounded-full border bg-slate-50 px-3 py-1.5 text-sm hover:border-indigo-400 hover:bg-indigo-50"
                >
                  + {p.name} ({p.unit})
                </button>
              ))
            )}
          </div>

          <form onSubmit={addCustomToCart} className="mb-4 grid gap-3 sm:grid-cols-4">
            <input
              placeholder="Type product (e.g. Toor Dal)"
              value={customItem.product_name}
              onChange={(e) =>
                setCustomItem({ ...customItem, product_name: e.target.value })
              }
              className="rounded-lg border px-3 py-2 text-sm sm:col-span-2"
            />
            <input
              type="number"
              min="0.5"
              step="0.5"
              value={customItem.requested_qty}
              onChange={(e) =>
                setCustomItem({ ...customItem, requested_qty: e.target.value })
              }
              className="rounded-lg border px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                placeholder="Unit"
                value={customItem.unit}
                onChange={(e) => setCustomItem({ ...customItem, unit: e.target.value })}
                className="w-20 rounded-lg border px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700"
              >
                Add
              </button>
            </div>
          </form>

          {cart.length > 0 && (
            <div className="rounded-lg border bg-slate-50 p-4">
              <p className="mb-2 text-sm font-semibold">Your Grocery List</p>
              <ul className="space-y-1 text-sm">
                {cart.map((item, idx) => (
                  <li key={idx} className="flex items-center justify-between">
                    <span>
                      {item.product_name} — {item.requested_qty} {item.unit}
                    </span>
                    <button
                      onClick={() => setCart(cart.filter((_, i) => i !== idx))}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              <button
                onClick={handleSubmitOrder}
                className="mt-4 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Submit Order
              </button>
            </div>
          )}
        </section>
      )}

      {/* My Orders */}
      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-lg font-semibold">My Orders</h3>
        {orders.length === 0 ? (
          <p className="text-sm text-slate-500">You have not placed any orders yet.</p>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <div key={order.id} className="rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">Order #{order.id}</p>
                  <span className="rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-medium text-indigo-700">
                    {order.status.replaceAll("_", " ")}
                  </span>
                </div>
                <ul className="mt-2 list-disc pl-5 text-sm text-slate-700">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      {item.product_name} — {item.requested_qty} {item.unit}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}