import { useEffect, useState } from "react";
import {
  ClipboardList,
  Edit3,
  PackagePlus,
  Store,
  Trash2,
  Upload,
} from "lucide-react";
import {
  addHomemadeProduct,
  deleteHomemadeProduct,
  getHomemadeOrders,
  getMyHomemadeProducts,
  getMySellerProfile,
  saveSellerProfile,
  updateHomemadeOrderStatus,
  updateHomemadeProduct,
} from "../api";
import { formatRelativeTime } from "../demoStore";
import AutomationCenterPanel from "./AutomationCenterPanel";
import { EmptyState, SafeImage, StatusLabel } from "./UiPrimitives";

const HOMEMADE_STATUSES = [
  "Placed",
  "Accepted",
  "Preparing",
  "Out for Delivery",
  "Ready for Pickup",
  "Delivered",
  "Cancelled",
];

const PRESET_IMAGES = [
  { label: "Murukku", url: "/images/murukku.jpg" },
  { label: "Mixture", url: "/images/mixture.jpg" },
  { label: "Mango Pickle", url: "/images/mango_pickle.jpg" },
  { label: "Laddu", url: "/images/motichoor_laddu.jpg" },
];

export default function SellerDashboard({ token, activeTab, onToast, onDataChanged }) {
  const [profile, setProfile] = useState({
    store_name: "",
    location: "",
    description: "",
  });
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    pack_size: "200g",
    price_inr: "",
    category: "Savories",
    image_url: "/images/murukku.jpg",
    available: true,
  });

  const loadAll = async () => {
    try {
      const [prof, prods, ords] = await Promise.all([
        getMySellerProfile(token),
        getMyHomemadeProducts(token),
        getHomemadeOrders(token),
      ]);
      setProfile(prof);
      setProducts(prods);
      setOrders(ords);
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  useEffect(() => {
    loadAll();
  }, [token]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await saveSellerProfile(token, profile);
      onToast?.("Seller store profile updated.", "success");
      loadAll();
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const handleImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onToast?.("Please keep product image under 2 MB.", "warning");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, image_url: String(reader.result || "") }));
    reader.readAsDataURL(file);
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateHomemadeProduct(token, editingId, form);
        onToast?.("Homemade listing updated.", "success");
      } else {
        await addHomemadeProduct(token, form);
        onToast?.("New homemade product published to the marketplace.", "success");
      }
      setEditingId(null);
      setForm({
        name: "",
        description: "",
        pack_size: "200g",
        price_inr: "",
        category: "Savories",
        image_url: "/images/murukku.jpg",
        available: true,
      });
      loadAll();
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const startEdit = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      description: p.description || "",
      pack_size: p.pack_size,
      price_inr: String(p.price_inr),
      category: p.category || "Savories",
      image_url: p.image_url || "/images/murukku.jpg",
      available: p.available !== false,
    });
  };

  const handleToggleAvailable = async (p) => {
    try {
      await updateHomemadeProduct(token, p.id, { available: !p.available });
      loadAll();
      onToast?.(
        `${p.name} marked ${!p.available ? "available" : "unavailable"}.`,
        "info"
      );
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const handleDelete = async (productId) => {
    try {
      await deleteHomemadeProduct(token, productId);
      onToast?.("Listing removed.", "info");
      loadAll();
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const handleOrderStatus = async (orderId, status) => {
    try {
      await updateHomemadeOrderStatus(token, orderId, status);
      onToast?.(`Order HM-#${orderId} updated to ${status} and buyer notified.`, "success");
      loadAll();
      onDataChanged?.();
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  if (activeTab === "automations") {
    return <AutomationCenterPanel token={token} onToast={onToast} />;
  }

  if (activeTab === "profile") {
    return (
      <section className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <Store className="h-5 w-5 text-indigo-600" />
          <h3 className="text-base font-semibold text-slate-900">Homemade Store Profile</h3>
        </div>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Store Name</label>
            <input
              required
              value={profile.store_name}
              onChange={(e) => setProfile({ ...profile, store_name: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Location / Area</label>
            <input
              required
              value={profile.location}
              onChange={(e) => setProfile({ ...profile, location: e.target.value })}
              placeholder="e.g., Race Course, Coimbatore"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Store Description</label>
            <textarea
              rows={3}
              value={profile.description}
              onChange={(e) => setProfile({ ...profile, description: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Save Store Profile
          </button>
        </form>
      </section>
    );
  }

  if (activeTab === "listings") {
    return (
      <div className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PackagePlus className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                {editingId ? "Edit Homemade Listing" : "Add Homemade Product"}
              </h3>
            </div>
            {editingId && (
              <button
                onClick={() => {
                  setEditingId(null);
                  setForm({
                    name: "",
                    description: "",
                    pack_size: "200g",
                    price_inr: "",
                    category: "Savories",
                    image_url: "/images/murukku.jpg",
                    available: true,
                  });
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-900"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmitProduct} className="grid gap-3 md:grid-cols-4">
            <input
              required
              placeholder="Product name (e.g., Butter Murukku)"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs md:col-span-2 focus:border-indigo-500 focus:outline-none"
            />
            <input
              required
              placeholder="Pack size (e.g., 250g, 1 jar)"
              value={form.pack_size}
              onChange={(e) => setForm({ ...form, pack_size: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <input
              required
              type="number"
              min="1"
              placeholder="Fixed Price (₹)"
              value={form.price_inr}
              onChange={(e) => setForm({ ...form, price_inr: e.target.value })}
              className="tabular-nums rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            >
              <option value="Savories">Savories</option>
              <option value="Pickles">Pickles</option>
              <option value="Sweets">Sweets</option>
            </select>
            <input
              placeholder="Image URL or pick preset below"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs md:col-span-2 focus:border-indigo-500 focus:outline-none"
            />
            <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
              <Upload className="h-3.5 w-3.5" />
              Upload Photo
              <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
            </label>
            <textarea
              rows={2}
              placeholder="Short description (ingredients, freshness, oil used)..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs md:col-span-3 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {editingId ? "Save Changes" : "Publish Product"}
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-400">Studio presets:</span>
            {PRESET_IMAGES.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => setForm((f) => ({ ...f, image_url: preset.url }))}
                className={`rounded-md border px-2 py-1 text-[11px] ${
                  form.image_url === preset.url
                    ? "border-indigo-400 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div key={p.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="aspect-[4/3] w-full bg-slate-100">
                <SafeImage
                  src={p.image_url}
                  alt={p.name}
                  fallbackLabel={p.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">{p.name}</h4>
                    <p className="text-xs text-slate-500">
                      {p.category} · {p.pack_size}
                    </p>
                  </div>
                  <p className="tabular-nums font-mono text-sm font-semibold text-slate-900">
                    ₹{p.price_inr}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                  <button
                    onClick={() => handleToggleAvailable(p)}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                      p.available
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-slate-100 text-slate-600"
                    }`}
                  >
                    {p.available ? "Available" : "Hidden"}
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => startEdit(p)}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Default: Incoming Direct Orders
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Active Listings</p>
          <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-slate-900">
            {products.filter((p) => p.available).length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Incoming Direct Orders</p>
          <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-slate-900">
            {orders.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Direct Order Value</p>
          <p className="tabular-nums mt-1 font-mono text-2xl font-semibold text-emerald-700">
            ₹{orders.reduce((s, o) => s + Number(o.total_amount || 0), 0)}
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No direct homemade orders yet"
          description="Buyers browsing the Homemade Store will send orders directly here."
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-slate-900">
                      HM-#{order.id}
                    </span>
                    <StatusLabel status={order.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Buyer: {order.buyer_name} · {order.fulfillment_type} · {order.payment_method} · {formatRelativeTime(order.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="tabular-nums font-mono text-sm font-semibold text-slate-900">
                    ₹{order.total_amount}
                  </span>
                  <select
                    value={order.status}
                    onChange={(e) => handleOrderStatus(order.id, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    {HOMEMADE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100 text-xs">
                {order.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between py-2 text-slate-700">
                    <span>
                      {item.name} ({item.pack_size}) × {item.qty}
                    </span>
                    <span className="tabular-nums font-mono">₹{item.price_inr * item.qty}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] text-slate-500">
                Fulfillment: {order.delivery_address}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
