import { useEffect, useState } from "react";
import {
  addProduct,
  getMyProducts,
  getOrders,
  saveWholesalerProfile,
  updateOrderStatus,
  updateProduct,
} from "./api";

const ORDER_STATUSES = [
  "placed",
  "confirmed",
  "packed",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export default function WholesalerDashboard({ token }) {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [profile, setProfile] = useState({
    shop_name: "",
    city: "",
    address: "",
    pincode: "",
  });

  const [newProduct, setNewProduct] = useState({
    name: "",
    unit: "kg",
    category: "General",
    stock_qty: 0,
    reorder_level: 10,
  });

  const loadData = async () => {
    try {
      const [prods, ords] = await Promise.all([
        getMyProducts(token),
        getOrders(token),
      ]);
      setProducts(prods);
      setOrders(ords);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await saveWholesalerProfile(token, profile);
      setNotice("Shop profile saved! Retailers can now discover you.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await addProduct(token, {
        ...newProduct,
        stock_qty: Number(newProduct.stock_qty),
        reorder_level: Number(newProduct.reorder_level),
      });
      setNewProduct({
        name: "",
        unit: "kg",
        category: "General",
        stock_qty: 0,
        reorder_level: 10,
      });
      setNotice("Product added to your catalogue.");
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdjustStock = async (product, delta) => {
    try {
      const nextStock = Math.max(0, Number(product.stock_qty) + delta);
      await updateProduct(token, product.id, { stock_qty: nextStock });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (orderId, status) => {
    setError("");
    setNotice("");
    try {
      await updateOrderStatus(token, orderId, status);
      setNotice(`Order #${orderId} updated to ${status.replaceAll("_", " ")} and retailer notified.`);
      loadData();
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

      {/* Shop Profile */}
      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-lg font-semibold">Shop Profile</h3>
        <form onSubmit={handleSaveProfile} className="grid gap-3 sm:grid-cols-2">
          <input
            placeholder="Shop Name"
            value={profile.shop_name}
            onChange={(e) => setProfile({ ...profile, shop_name: e.target.value })}
            required
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            placeholder="City"
            value={profile.city}
            onChange={(e) => setProfile({ ...profile, city: e.target.value })}
            required
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            placeholder="Address"
            value={profile.address}
            onChange={(e) => setProfile({ ...profile, address: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            placeholder="Pincode"
            value={profile.pincode}
            onChange={(e) => setProfile({ ...profile, pincode: e.target.value })}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 sm:w-fit"
          >
            Save Shop Profile
          </button>
        </form>
      </section>

      {/* Catalogue & Inventory */}
      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-lg font-semibold">Catalogue & Inventory</h3>
        <form onSubmit={handleAddProduct} className="mb-5 grid gap-3 sm:grid-cols-5">
          <input
            placeholder="Product name (e.g. Rice)"
            value={newProduct.name}
            onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
            required
            className="rounded-lg border px-3 py-2 text-sm sm:col-span-2"
          />
          <input
            placeholder="Unit (kg, litre, packet)"
            value={newProduct.unit}
            onChange={(e) => setNewProduct({ ...newProduct, unit: e.target.value })}
            required
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <input
            type="number"
            placeholder="Stock qty"
            value={newProduct.stock_qty}
            onChange={(e) => setNewProduct({ ...newProduct, stock_qty: e.target.value })}
            required
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Add Product
          </button>
        </form>

        {products.length === 0 ? (
          <p className="text-sm text-slate-500">No products added yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-slate-500">
                <tr>
                  <th className="py-2">Product</th>
                  <th className="py-2">Category</th>
                  <th className="py-2">Stock</th>
                  <th className="py-2">Quick Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {products.map((p) => {
                  const isLow = p.stock_qty <= p.reorder_level;
                  return (
                    <tr key={p.id}>
                      <td className="py-2 font-medium">{p.name}</td>
                      <td className="py-2 text-slate-500">{p.category}</td>
                      <td className="py-2">
                        <span className={isLow ? "font-semibold text-red-600" : ""}>
                          {p.stock_qty} {p.unit}
                        </span>
                        {isLow && (
                          <span className="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">
                            Low
                          </span>
                        )}
                      </td>
                      <td className="py-2 space-x-2">
                        <button
                          onClick={() => handleAdjustStock(p, -5)}
                          className="rounded border px-2 py-0.5 text-xs hover:bg-slate-100"
                        >
                          -5
                        </button>
                        <button
                          onClick={() => handleAdjustStock(p, 10)}
                          className="rounded border px-2 py-0.5 text-xs hover:bg-slate-100"
                        >
                          +10
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Incoming Orders */}
      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-lg font-semibold">Incoming Retailer Orders</h3>
        {orders.length === 0 ? (
          <p className="text-sm text-slate-500">No orders yet.</p>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">Order #{order.id}</p>
                    <p className="text-xs text-slate-500">
                      Retailer ID: {order.retailer_id} •{" "}
                      {new Date(order.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {order.status === "placed" && (
                      <button
                        onClick={() => handleStatusChange(order.id, "packed")}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                      >
                        Mark Packed & Notify
                      </button>
                    )}
                    <select
                      value={order.status}
                      onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      className="rounded-lg border px-3 py-1.5 text-sm"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <ul className="mt-3 list-disc pl-5 text-sm text-slate-700">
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