import {
  computeDaysUntil,
  DEMO_ACCOUNTS,
  hashDemoPassword,
  isRuleEnabled,
  loadState,
  logAutomationEvent,
  nextId,
  pushNotification,
  resetDemoState,
  saveState,
  stripUser,
  verifyDemoPassword,
} from "./demoStore";

const MODE_STORAGE_KEY = "smartorder_connection_mode";
const LIVE_URL_STORAGE_KEY = "smartorder_fastapi_url";
const DEFAULT_FASTAPI_URL = "http://127.0.0.1:8000";

export { DEMO_ACCOUNTS };

export function getBackendSettings() {
  return {
    mode: localStorage.getItem(MODE_STORAGE_KEY) || "demo",
    liveUrl: localStorage.getItem(LIVE_URL_STORAGE_KEY) || DEFAULT_FASTAPI_URL,
  };
}

export function setBackendSettings({ mode, liveUrl }) {
  if (mode) localStorage.setItem(MODE_STORAGE_KEY, mode);
  if (liveUrl !== undefined) localStorage.setItem(LIVE_URL_STORAGE_KEY, liveUrl);
}

export async function probeFastApiBackend(customUrl) {
  const url = (customUrl || getBackendSettings().liveUrl || DEFAULT_FASTAPI_URL).replace(/\/+$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch(`${url}/`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { reachable: false, url };
    return { reachable: true, url };
  } catch {
    clearTimeout(timer);
    return { reachable: false, url };
  }
}

export async function checkAiServerHealth() {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) return { gemini_configured: false };
    return await res.json();
  } catch {
    return { gemini_configured: false };
  }
}

function getDemoUserFromToken(token) {
  if (!token || !String(token).startsWith("demo_token_")) return null;
  const id = Number(String(token).replace("demo_token_", ""));
  if (!Number.isFinite(id)) return null;
  const state = loadState();
  return state.users.find((u) => u.id === id) || null;
}

async function tryLiveRequest(path, { method = "GET", body, token } = {}) {
  const { mode, liveUrl } = getBackendSettings();
  if (mode !== "live") return { handled: false };
  if (token && String(token).startsWith("demo_token_")) return { handled: false };

  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${liveUrl.replace(/\/+$/, "")}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timer);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.detail || "Live backend request failed");
    return { handled: true, data };
  } catch (err) {
    clearTimeout(timer);
    // Network unreachable: seamlessly fall back to demo mode
    if (err.name === "AbortError" || err instanceof TypeError) {
      setBackendSettings({ mode: "demo" });
      return { handled: false };
    }
    throw err;
  }
}

function requireDemoUser(token) {
  const user = getDemoUserFromToken(token);
  if (!user) throw new Error("Please sign in again.");
  return user;
}

function assertRole(user, allowedRoles) {
  const list = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  if (!list.includes(user.role)) {
    throw new Error(`Access denied. Only ${list.join(" / ")} accounts can perform this action.`);
  }
}

// ---------- RESET DEMO ----------
export function resetAllDemoData() {
  return resetDemoState();
}

// ---------- PHASE 1: AUTH ----------
export async function registerUser(formData) {
  const live = await tryLiveRequest("/auth/register", { method: "POST", body: formData });
  if (live.handled) return live.data;

  const state = loadState();
  const email = String(formData.email || "").trim().toLowerCase();
  const phone = String(formData.phone || "").trim();
  const name = String(formData.name || "").trim();
  const password = String(formData.password || "");
  const role = formData.role;

  if (!name || !email || !phone || !password) {
    throw new Error("Please complete all required fields.");
  }
  if (!["retailer", "wholesaler", "seller", "entrepreneur"].includes(role)) {
    throw new Error("Please select a valid role.");
  }
  if (state.users.some((u) => u.email === email || u.phone === phone)) {
    throw new Error("Email or phone number is already registered.");
  }

  const newUser = {
    id: nextId(state, "user"),
    name,
    shop_label: formData.shop_name?.trim() || name,
    email,
    phone,
    password_hash: hashDemoPassword(password),
    role,
    city: formData.city?.trim() || "Coimbatore",
  };
  state.users.push(newUser);
  if (role === "wholesaler") {
    state.wholesalerProfiles.push({
      user_id: newUser.id,
      shop_name: newUser.shop_label,
      city: newUser.city,
      address: "",
      pincode: "",
      description: "",
    });
  } else if (role === "seller") {
    state.sellerProfiles.push({
      user_id: newUser.id,
      store_name: newUser.shop_label,
      location: newUser.city,
      description: "",
    });
  }
  saveState(state);
  return stripUser(newUser);
}

export async function loginUser(credentials) {
  const live = await tryLiveRequest("/auth/login", { method: "POST", body: credentials });
  if (live.handled) return live.data;

  const state = loadState();
  const email = String(credentials.email || "").trim().toLowerCase();
  const password = String(credentials.password || "");
  const user = state.users.find((u) => u.email === email);
  if (!user || !verifyDemoPassword(user, password)) {
    throw new Error("Invalid email or password.");
  }
  return {
    access_token: `demo_token_${user.id}`,
    token_type: "bearer",
    user: stripUser(user),
  };
}

export async function loginDemoRole(role) {
  const account = DEMO_ACCOUNTS.find((a) => a.role === role);
  if (!account) throw new Error("Demo role not found.");
  return loginUser({ email: account.email, password: account.demoKey });
}

export async function getCurrentUser(token) {
  const live = await tryLiveRequest("/auth/me", { token });
  if (live.handled) return live.data;

  const user = requireDemoUser(token);
  return stripUser(user);
}

// ---------- NOTIFICATIONS ----------
export async function getNotifications(token) {
  const live = await tryLiveRequest("/wholesale/notifications", { token });
  if (live.handled) return live.data;

  const user = requireDemoUser(token);
  const state = loadState();
  return state.notifications
    .filter((n) => n.user_id === user.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function markNotificationRead(token, notificationId) {
  const live = await tryLiveRequest(`/wholesale/notifications/${notificationId}/read`, {
    method: "PATCH",
    token,
  });
  if (live.handled) return live.data;

  const user = requireDemoUser(token);
  const state = loadState();
  const notif = state.notifications.find((n) => n.id === notificationId && n.user_id === user.id);
  if (!notif) throw new Error("Notification not found.");
  notif.is_read = true;
  saveState(state);
  return notif;
}

export async function markAllNotificationsRead(token) {
  const user = requireDemoUser(token);
  const state = loadState();
  for (const n of state.notifications) {
    if (n.user_id === user.id) n.is_read = true;
  }
  saveState(state);
  return { ok: true };
}

// ---------- PHASE 2: WHOLESALER ----------
export async function getMyWholesalerProfile(token) {
  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  return (
    state.wholesalerProfiles.find((p) => p.user_id === user.id) || {
      user_id: user.id,
      shop_name: user.shop_label || user.name,
      city: user.city || "Coimbatore",
      address: "",
      pincode: "",
      description: "",
    }
  );
}

export async function saveWholesalerProfile(token, profile) {
  const live = await tryLiveRequest("/wholesale/profile", {
    method: "POST",
    body: profile,
    token,
  });
  if (live.handled) return live.data;

  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  if (!profile.shop_name?.trim() || !profile.city?.trim()) {
    throw new Error("Shop name and city are required.");
  }

  const state = loadState();
  const existing = state.wholesalerProfiles.find((p) => p.user_id === user.id);
  const nextProfile = {
    user_id: user.id,
    shop_name: profile.shop_name.trim(),
    city: profile.city.trim(),
    address: (profile.address || "").trim(),
    pincode: (profile.pincode || "").trim(),
    description: (profile.description || "").trim(),
  };
  if (existing) Object.assign(existing, nextProfile);
  else state.wholesalerProfiles.push(nextProfile);

  const userRecord = state.users.find((u) => u.id === user.id);
  if (userRecord) userRecord.shop_label = nextProfile.shop_name;

  saveState(state);
  return nextProfile;
}

export async function getMyProducts(token) {
  const live = await tryLiveRequest("/wholesale/products/mine", { token });
  if (live.handled) return live.data;

  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  return state.products.filter((p) => p.wholesaler_id === user.id);
}

export async function addProduct(token, product) {
  const live = await tryLiveRequest("/wholesale/products", {
    method: "POST",
    body: product,
    token,
  });
  if (live.handled) return live.data;

  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  if (!product.name?.trim() || !product.unit?.trim()) {
    throw new Error("Product name and unit are required.");
  }

  const state = loadState();
  const created = {
    id: nextId(state, "product"),
    wholesaler_id: user.id,
    name: product.name.trim(),
    unit: product.unit.trim(),
    category: (product.category || "General").trim(),
    stock_qty: Math.max(0, Number(product.stock_qty) || 0),
    reorder_level: Math.max(0, Number(product.reorder_level) || 10),
    expiry_date: product.expiry_date || null,
    is_active: true,
  };
  state.products.unshift(created);

  // Trigger automation if initially at/below reorder level
  if (created.stock_qty <= created.reorder_level) {
    if (isRuleEnabled(state, "rule_low_stock_alert")) {
      pushNotification(
        state,
        user.id,
        `Low Stock: ${created.name}`,
        `${created.name} is at ${created.stock_qty} ${created.unit} (reorder level: ${created.reorder_level}).`,
        "alert"
      );
    }
    logAutomationEvent(
      state,
      "rule_low_stock_alert",
      `Low Stock: ${created.name} (${created.stock_qty} ${created.unit} ≤ ${created.reorder_level})`,
      user.shop_label || user.name,
      `user:${user.id}`
    );
  }

  saveState(state);
  return created;
}

export async function updateProduct(token, productId, updates) {
  const live = await tryLiveRequest(`/wholesale/products/${productId}`, {
    method: "PATCH",
    body: updates,
    token,
  });
  if (live.handled) return live.data;

  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  const prod = state.products.find((p) => p.id === productId && p.wholesaler_id === user.id);
  if (!prod) throw new Error("Product not found.");

  const prevLow = prod.stock_qty <= prod.reorder_level;
  if (updates.name !== undefined) prod.name = String(updates.name).trim() || prod.name;
  if (updates.unit !== undefined) prod.unit = String(updates.unit).trim() || prod.unit;
  if (updates.category !== undefined) prod.category = String(updates.category).trim() || "General";
  if (updates.stock_qty !== undefined) prod.stock_qty = Math.max(0, Number(updates.stock_qty) || 0);
  if (updates.reorder_level !== undefined) prod.reorder_level = Math.max(0, Number(updates.reorder_level) || 0);
  if (updates.expiry_date !== undefined) prod.expiry_date = updates.expiry_date || null;
  if (updates.is_active !== undefined) prod.is_active = Boolean(updates.is_active);

  const nowLow = prod.stock_qty <= prod.reorder_level;
  if (!prevLow && nowLow) {
    if (isRuleEnabled(state, "rule_low_stock_alert")) {
      pushNotification(
        state,
        user.id,
        `Low Stock Alert: ${prod.name}`,
        `${prod.name} dropped to ${prod.stock_qty} ${prod.unit} (reorder level: ${prod.reorder_level}).`,
        "alert"
      );
    }
    logAutomationEvent(
      state,
      "rule_low_stock_alert",
      `Low Stock: ${prod.name} (${prod.stock_qty} ${prod.unit} ≤ ${prod.reorder_level})`,
      user.shop_label || user.name,
      `user:${user.id}`
    );
  }

  saveState(state);
  return prod;
}

export async function deleteProduct(token, productId) {
  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  const idx = state.products.findIndex((p) => p.id === productId && p.wholesaler_id === user.id);
  if (idx === -1) throw new Error("Product not found.");
  state.products.splice(idx, 1);
  saveState(state);
  return { ok: true };
}

// ---------- PHASE 2: RETAILER ----------
export async function discoverWholesalers(token, { city = "", q = "" } = {}) {
  const params = new URLSearchParams();
  if (city) params.set("city", city);
  if (q) params.set("q", q);
  const query = params.toString() ? `?${params.toString()}` : "";

  const live = await tryLiveRequest(`/wholesale/wholesalers${query}`, { token });
  if (live.handled) return live.data;

  requireDemoUser(token);
  const state = loadState();
  const cLower = city.trim().toLowerCase();
  const qLower = q.trim().toLowerCase();
  return state.wholesalerProfiles.filter((w) => {
    if (cLower && !w.city.toLowerCase().includes(cLower)) return false;
    if (qLower && !w.shop_name.toLowerCase().includes(qLower) && !(w.description || "").toLowerCase().includes(qLower)) return false;
    return true;
  });
}

export async function getPreferredWholesalers(token) {
  const user = requireDemoUser(token);
  assertRole(user, "retailer");
  const state = loadState();
  return state.preferredWholesalers[user.id] || [];
}

export async function togglePreferredWholesaler(token, wholesalerId) {
  const user = requireDemoUser(token);
  assertRole(user, "retailer");
  const state = loadState();
  const list = state.preferredWholesalers[user.id] || [];
  const nextList = list.includes(wholesalerId)
    ? list.filter((id) => id !== wholesalerId)
    : [...list, wholesalerId];
  state.preferredWholesalers[user.id] = nextList;
  saveState(state);
  return nextList;
}

export async function getWholesalerCatalogue(token, wholesalerId) {
  const live = await tryLiveRequest(`/wholesale/wholesalers/${wholesalerId}/products`, { token });
  if (live.handled) return live.data;

  requireDemoUser(token);
  const state = loadState();
  // Strict rule: return ONLY active products, NO private prices!
  return state.products
    .filter((p) => p.wholesaler_id === wholesalerId && p.is_active)
    .map(({ id, wholesaler_id, name, unit, category, stock_qty, is_active }) => ({
      id,
      wholesaler_id,
      name,
      unit,
      category,
      stock_qty,
      is_active,
    }));
}

export async function createOrder(token, order) {
  const live = await tryLiveRequest("/wholesale/orders", {
    method: "POST",
    body: order,
    token,
  });
  if (live.handled) return live.data;

  const user = requireDemoUser(token);
  assertRole(user, "retailer");
  if (!order.wholesaler_id || !Array.isArray(order.items) || order.items.length === 0) {
    throw new Error("Add at least one item before submitting the order.");
  }

  const state = loadState();
  const wholesaler = state.wholesalerProfiles.find((w) => w.user_id === order.wholesaler_id);
  const orderId = nextId(state, "order");
  const newOrder = {
    id: orderId,
    retailer_id: user.id,
    retailer_name: user.shop_label || user.name,
    wholesaler_id: order.wholesaler_id,
    wholesaler_name: wholesaler?.shop_name || "Wholesaler",
    status: "placed",
    created_at: new Date().toISOString(),
    items: order.items.map((item) => ({
      id: nextId(state, "orderItem"),
      product_id: item.product_id || null,
      product_name: String(item.product_name || "").trim(),
      requested_qty: Math.max(0.1, Number(item.requested_qty) || 1),
      unit: String(item.unit || "kg").trim(),
    })),
  };
  state.orders.unshift(newOrder);

  if (isRuleEnabled(state, "rule_wholesale_order_placed")) {
    pushNotification(
      state,
      newOrder.wholesaler_id,
      `New Order #${newOrder.id} Received`,
      `${newOrder.retailer_name} submitted a ${newOrder.items.length}-item grocery list.`,
      "wholesale"
    );
  }
  logAutomationEvent(
    state,
    "rule_wholesale_order_placed",
    `Wholesale Order #${newOrder.id} placed (${newOrder.items.length} items)`,
    newOrder.wholesaler_name,
    `user:${newOrder.wholesaler_id}`
  );

  saveState(state);
  return newOrder;
}

export async function getOrders(token) {
  const live = await tryLiveRequest("/wholesale/orders", { token });
  if (live.handled) return live.data;

  const user = requireDemoUser(token);
  const state = loadState();
  if (user.role === "retailer") {
    return state.orders
      .filter((o) => o.retailer_id === user.id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
  if (user.role === "wholesaler") {
    return state.orders
      .filter((o) => o.wholesaler_id === user.id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
  throw new Error("Only retailers and wholesalers have wholesale orders.");
}

export async function updateOrderStatus(token, orderId, status) {
  const live = await tryLiveRequest(`/wholesale/orders/${orderId}/status`, {
    method: "PATCH",
    body: { status },
    token,
  });
  if (live.handled) return live.data;

  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  const order = state.orders.find((o) => o.id === orderId && o.wholesaler_id === user.id);
  if (!order) throw new Error("Order not found.");

  order.status = status;
  const readable = status.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());

  if (isRuleEnabled(state, "rule_order_status_updated")) {
    pushNotification(
      state,
      order.retailer_id,
      `Order #${order.id} — ${readable}`,
      `${order.wholesaler_name} updated Order #${order.id} to ${readable}.`,
      "wholesale"
    );
  }
  logAutomationEvent(
    state,
    "rule_order_status_updated",
    `Order #${order.id} marked ${readable}`,
    order.retailer_name,
    `user:${user.id}`
  );

  saveState(state);
  return order;
}

// ---------- PHASE 4: WHOLESALER PRIVATE RECORDS ----------
export async function getPrivateRetailerPrices(token) {
  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  return state.retailerPrices.filter((r) => r.wholesaler_id === user.id);
}

export async function savePrivateRetailerPrice(token, entry) {
  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  const priceNum = Number(entry.unit_price);
  if (!entry.retailer_id || !entry.product_id || !Number.isFinite(priceNum) || priceNum <= 0) {
    throw new Error("Select a retailer, product, and valid positive price.");
  }

  const retailer = state.users.find((u) => u.id === Number(entry.retailer_id) && u.role === "retailer");
  const product = state.products.find((p) => p.id === Number(entry.product_id) && p.wholesaler_id === user.id);
  if (!product) throw new Error("Product not found in your catalogue.");

  const existing = state.retailerPrices.find(
    (r) => r.wholesaler_id === user.id && r.retailer_id === Number(entry.retailer_id) && r.product_id === product.id
  );
  if (existing) {
    existing.unit_price = priceNum;
    saveState(state);
    return existing;
  }

  const created = {
    id: nextId(state, "retailerPrice"),
    wholesaler_id: user.id,
    retailer_id: Number(entry.retailer_id),
    retailer_name: retailer?.shop_label || retailer?.name || `Retailer #${entry.retailer_id}`,
    product_id: product.id,
    product_name: product.name,
    unit: product.unit,
    unit_price: priceNum,
  };
  state.retailerPrices.unshift(created);
  saveState(state);
  return created;
}

export async function deletePrivateRetailerPrice(token, id) {
  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  state.retailerPrices = state.retailerPrices.filter(
    (r) => !(r.id === id && r.wholesaler_id === user.id)
  );
  saveState(state);
  return { ok: true };
}

export async function getKnownRetailersForWholesaler(token) {
  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  const seen = new Map();
  for (const u of state.users) {
    if (u.role === "retailer") {
      seen.set(u.id, { id: u.id, name: u.shop_label || u.name, city: u.city || "Coimbatore" });
    }
  }
  return [...seen.values()];
}

export async function getInternalNotes(token) {
  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  return state.internalNotes
    .filter((n) => n.wholesaler_id === user.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function saveInternalNote(token, payload) {
  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  if (!payload.note?.trim()) throw new Error("Please enter an internal note.");

  const created = {
    id: nextId(state, "internalNote"),
    wholesaler_id: user.id,
    order_id: payload.order_id ? Number(payload.order_id) : null,
    retailer_name: (payload.retailer_name || "General").trim(),
    amount_inr: payload.amount_inr ? Number(payload.amount_inr) : null,
    payment_status: payload.payment_status || "Pending Settlement",
    note: payload.note.trim(),
    created_at: new Date().toISOString(),
  };
  state.internalNotes.unshift(created);
  saveState(state);
  return created;
}

export async function deleteInternalNote(token, noteId) {
  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  state.internalNotes = state.internalNotes.filter(
    (n) => !(n.id === noteId && n.wholesaler_id === user.id)
  );
  saveState(state);
  return { ok: true };
}

// ---------- PHASE 4: HOMEMADE MARKETPLACE (SEPARATE) ----------
export async function getHomemadeCatalogue() {
  const state = loadState();
  return state.homemadeProducts.filter((p) => p.available);
}

export async function getMySellerProfile(token) {
  const user = requireDemoUser(token);
  assertRole(user, "seller");
  const state = loadState();
  return (
    state.sellerProfiles.find((p) => p.user_id === user.id) || {
      user_id: user.id,
      store_name: user.shop_label || user.name,
      location: user.city || "Coimbatore",
      description: "",
    }
  );
}

export async function saveSellerProfile(token, profile) {
  const user = requireDemoUser(token);
  assertRole(user, "seller");
  if (!profile.store_name?.trim() || !profile.location?.trim()) {
    throw new Error("Store name and location are required.");
  }
  const state = loadState();
  const existing = state.sellerProfiles.find((p) => p.user_id === user.id);
  const next = {
    user_id: user.id,
    store_name: profile.store_name.trim(),
    location: profile.location.trim(),
    description: (profile.description || "").trim(),
  };
  if (existing) Object.assign(existing, next);
  else state.sellerProfiles.push(next);

  // Sync seller metadata on products
  for (const prod of state.homemadeProducts) {
    if (prod.seller_id === user.id) {
      prod.seller_name = next.store_name;
      prod.seller_location = next.location;
    }
  }
  saveState(state);
  return next;
}

export async function getMyHomemadeProducts(token) {
  const user = requireDemoUser(token);
  assertRole(user, "seller");
  const state = loadState();
  return state.homemadeProducts.filter((p) => p.seller_id === user.id);
}

export async function addHomemadeProduct(token, payload) {
  const user = requireDemoUser(token);
  assertRole(user, "seller");
  const price = Number(payload.price_inr);
  if (!payload.name?.trim() || !payload.pack_size?.trim() || !Number.isFinite(price) || price <= 0) {
    throw new Error("Name, pack size, and a valid ₹ price are required.");
  }
  const state = loadState();
  const sellerProfile = state.sellerProfiles.find((p) => p.user_id === user.id);
  const created = {
    id: nextId(state, "homemadeProduct"),
    seller_id: user.id,
    seller_name: sellerProfile?.store_name || user.shop_label || user.name,
    seller_location: sellerProfile?.location || user.city || "Coimbatore",
    name: payload.name.trim(),
    description: (payload.description || "").trim(),
    pack_size: payload.pack_size.trim(),
    price_inr: price,
    image_url: payload.image_url?.trim() || "/images/murukku.jpg",
    category: (payload.category || "Savories").trim(),
    available: payload.available !== false,
  };
  state.homemadeProducts.unshift(created);
  saveState(state);
  return created;
}

export async function updateHomemadeProduct(token, productId, updates) {
  const user = requireDemoUser(token);
  assertRole(user, "seller");
  const state = loadState();
  const prod = state.homemadeProducts.find((p) => p.id === productId && p.seller_id === user.id);
  if (!prod) throw new Error("Product not found.");
  if (updates.name !== undefined) prod.name = String(updates.name).trim() || prod.name;
  if (updates.description !== undefined) prod.description = String(updates.description).trim();
  if (updates.pack_size !== undefined) prod.pack_size = String(updates.pack_size).trim() || prod.pack_size;
  if (updates.price_inr !== undefined) prod.price_inr = Math.max(1, Number(updates.price_inr) || prod.price_inr);
  if (updates.image_url !== undefined) prod.image_url = String(updates.image_url).trim() || prod.image_url;
  if (updates.category !== undefined) prod.category = String(updates.category).trim() || "Savories";
  if (updates.available !== undefined) prod.available = Boolean(updates.available);
  saveState(state);
  return prod;
}

export async function deleteHomemadeProduct(token, productId) {
  const user = requireDemoUser(token);
  assertRole(user, "seller");
  const state = loadState();
  state.homemadeProducts = state.homemadeProducts.filter(
    (p) => !(p.id === productId && p.seller_id === user.id)
  );
  saveState(state);
  return { ok: true };
}

export async function createHomemadeOrder(token, payload) {
  const user = requireDemoUser(token);
  if (!payload.seller_id || !Array.isArray(payload.items) || payload.items.length === 0) {
    throw new Error("Your cart is empty.");
  }
  const state = loadState();
  const seller = state.sellerProfiles.find((s) => s.user_id === payload.seller_id);
  const totalAmount = payload.items.reduce(
    (sum, item) => sum + Number(item.price_inr) * Number(item.qty),
    0
  );
  const order = {
    id: nextId(state, "homemadeOrder"),
    buyer_id: user.id,
    buyer_name: user.name,
    buyer_role: user.role,
    seller_id: payload.seller_id,
    seller_name: seller?.store_name || "Homemade Seller",
    fulfillment_type: payload.fulfillment_type || "Delivery",
    delivery_address:
      payload.fulfillment_type === "Pickup"
        ? `Pickup from ${seller?.store_name || "Seller"} (${seller?.location || ""})`
        : String(payload.delivery_address || "").trim(),
    payment_method: payload.payment_method || "Cash on Delivery",
    status: "Placed",
    total_amount: totalAmount,
    created_at: new Date().toISOString(),
    items: payload.items.map((item) => ({
      product_id: item.product_id,
      name: item.name,
      pack_size: item.pack_size,
      qty: Number(item.qty),
      price_inr: Number(item.price_inr),
    })),
  };
  state.homemadeOrders.unshift(order);

  if (isRuleEnabled(state, "rule_homemade_order_events")) {
    pushNotification(
      state,
      order.seller_id,
      `New Homemade Order #${order.id}`,
      `${order.buyer_name} placed a direct order worth ₹${order.total_amount} (${order.payment_method}).`,
      "homemade"
    );
  }
  logAutomationEvent(
    state,
    "rule_homemade_order_events",
    `Homemade Order #${order.id} placed (₹${order.total_amount})`,
    order.seller_name,
    `user:${order.seller_id}`
  );

  saveState(state);
  return order;
}

export async function getHomemadeOrders(token) {
  const user = requireDemoUser(token);
  const state = loadState();
  if (user.role === "seller") {
    return state.homemadeOrders
      .filter((o) => o.seller_id === user.id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
  return state.homemadeOrders
    .filter((o) => o.buyer_id === user.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function updateHomemadeOrderStatus(token, orderId, status) {
  const user = requireDemoUser(token);
  assertRole(user, "seller");
  const state = loadState();
  const order = state.homemadeOrders.find((o) => o.id === orderId && o.seller_id === user.id);
  if (!order) throw new Error("Homemade order not found.");
  order.status = status;

  if (isRuleEnabled(state, "rule_homemade_order_events")) {
    pushNotification(
      state,
      order.buyer_id,
      `Homemade Order #${order.id} — ${status}`,
      `${order.seller_name} updated your homemade order #${order.id} to ${status}.`,
      "homemade"
    );
  }
  logAutomationEvent(
    state,
    "rule_homemade_order_events",
    `Homemade Order #${order.id} → ${status}`,
    order.buyer_name,
    `user:${user.id}`
  );

  saveState(state);
  return order;
}

// ---------- PHASE 5: INTELLIGENCE & ALERTS ----------
export async function getWholesalerInsights(token) {
  const user = requireDemoUser(token);
  assertRole(user, "wholesaler");
  const state = loadState();
  const myProducts = state.products.filter((p) => p.wholesaler_id === user.id);
  const myOrders = state.orders.filter((o) => o.wholesaler_id === user.id);

  const lowStock = myProducts.filter((p) => p.stock_qty <= p.reorder_level);
  const expiringSoon = myProducts
    .map((p) => ({ ...p, days_left: computeDaysUntil(p.expiry_date) }))
    .filter((p) => p.days_left !== null && p.days_left <= 30)
    .sort((a, b) => a.days_left - b.days_left);

  // Top requested products
  const prodTotals = new Map();
  for (const order of myOrders) {
    for (const item of order.items) {
      const key = item.product_name;
      const cur = prodTotals.get(key) || { name: key, qty: 0, orders: 0, unit: item.unit };
      cur.qty += Number(item.requested_qty) || 0;
      cur.orders += 1;
      prodTotals.set(key, cur);
    }
  }
  const topProducts = [...prodTotals.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);

  // Frequent retailers
  const retTotals = new Map();
  for (const order of myOrders) {
    const key = order.retailer_name || `Retailer #${order.retailer_id}`;
    const cur = retTotals.get(key) || { name: key, orders: 0, items: 0 };
    cur.orders += 1;
    cur.items += order.items.length;
    retTotals.set(key, cur);
  }
  const frequentRetailers = [...retTotals.values()].sort((a, b) => b.orders - a.orders);

  // 14-day order trend
  const trendMap = new Map();
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    trendMap.set(key, { date: key, orders: 0, items: 0 });
  }
  for (const order of myOrders) {
    const d = new Date(order.created_at);
    const key = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    if (trendMap.has(key)) {
      trendMap.get(key).orders += 1;
      trendMap.get(key).items += order.items.length;
    }
  }

  return {
    kpis: {
      totalOrders: myOrders.length,
      pendingOrders: myOrders.filter((o) => ["placed", "confirmed"].includes(o.status)).length,
      packedOrDelivered: myOrders.filter((o) =>
        ["packed", "out_for_delivery", "delivered"].includes(o.status)
      ).length,
      lowStockCount: lowStock.length,
      expiringSoonCount: expiringSoon.length,
    },
    lowStock,
    expiringSoon,
    topProducts,
    frequentRetailers,
    orderTrend: [...trendMap.values()],
  };
}

export async function getRetailerInsights(token) {
  const user = requireDemoUser(token);
  assertRole(user, "retailer");
  const state = loadState();
  const myOrders = state.orders.filter((o) => o.retailer_id === user.id);

  // Reorder tracker based on past orders
  const itemHistory = new Map();
  for (const order of myOrders) {
    for (const item of order.items) {
      const key = item.product_name;
      const cur = itemHistory.get(key);
      const orderTime = new Date(order.created_at).getTime();
      if (!cur || orderTime > cur.lastTime) {
        itemHistory.set(key, {
          name: key,
          lastQty: item.requested_qty,
          unit: item.unit,
          lastOrdered: order.created_at,
          lastTime: orderTime,
          orderCount: (cur?.orderCount || 0) + 1,
          wholesalerId: order.wholesaler_id,
          wholesalerName: order.wholesaler_name,
        });
      } else {
        cur.orderCount += 1;
      }
    }
  }

  const reorderReminders = [...itemHistory.values()]
    .map((entry) => {
      const daysSince = Math.floor((Date.now() - entry.lastTime) / (1000 * 60 * 60 * 24));
      return {
        ...entry,
        daysSince,
        dueSoon: daysSince >= 5,
      };
    })
    .sort((a, b) => b.daysSince - a.daysSince)
    .slice(0, 6);

  // Estimated shelf expiry reminders based on category
  const expiryWatches = [
    { name: "Whole Wheat Atta", batch: "Last order 7d ago", status: "Use within 12 days", urgency: "amber" },
    { name: "Refined Sunflower Oil", batch: "Last order 13d ago", status: "Check seal & stock rotation", urgency: "amber" },
    { name: "Toor Dal", batch: "Dry pulse", status: "Reorder recommended soon", urgency: "slate" },
  ];

  const month = new Date().getMonth(); // 0-11
  const isWinterFestival = month === 11 || month === 0 || month === 9 || month === 10;
  const seasonalRecommendations = isWinterFestival
    ? [
        { name: "Organic Jaggery Powder", reason: "Peak Pongal & festive demand across Coimbatore households" },
        { name: "Urad Dal Whole", reason: "Strong weekend & festival batter demand" },
        { name: "Cold-Pressed Groundnut Oil", reason: "Preferred for traditional festive frying" },
        { name: "Sona Masoori Rice", reason: "Fast-moving staple for bulk monthly packs" },
      ]
    : [
        { name: "Crystal Salt & Spices", reason: "High pickle-season household demand" },
        { name: "Ragi Flour", reason: "Summer health drink & porridge staple" },
        { name: "White Sugar", reason: "Beverage & juice stall restocking trend" },
        { name: "Refined Sunflower Oil", reason: "Steady daily kirana turnover" },
      ];

  return { reorderReminders, expiryWatches, seasonalRecommendations };
}

// ---------- PHASE 6: AUTOMATION CENTER ----------
export async function getAutomationCenter(token) {
  const user = requireDemoUser(token);
  const state = loadState();
  const visibleLogs = state.automationLog
    .filter((entry) => {
      if (user.role === "wholesaler") return entry.owner_scope === `user:${user.id}`;
      if (user.role === "seller") return entry.owner_scope === `user:${user.id}`;
      return true;
    })
    .slice(0, 30);

  return {
    rules: state.automationRules,
    logs: visibleLogs,
  };
}

export async function toggleAutomationRule(token, ruleId) {
  requireDemoUser(token);
  const state = loadState();
  const rule = state.automationRules.find((r) => r.id === ruleId);
  if (!rule) throw new Error("Automation rule not found.");
  rule.enabled = !rule.enabled;
  saveState(state);
  return rule;
}

// ---------- PHASE 6: ENTREPRENEUR SAVED PLANS ----------
export async function getSavedBusinessPlans(token) {
  const user = requireDemoUser(token);
  assertRole(user, "entrepreneur");
  const state = loadState();
  return state.savedBusinessPlans
    .filter((p) => p.user_id === user.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function saveBusinessPlan(token, payload) {
  const user = requireDemoUser(token);
  assertRole(user, "entrepreneur");
  const state = loadState();
  const saved = {
    id: nextId(state, "businessPlan"),
    user_id: user.id,
    location: payload.location,
    budget: payload.budget,
    interest: payload.interest,
    plan: payload.plan,
    created_at: new Date().toISOString(),
  };
  state.savedBusinessPlans.unshift(saved);
  saveState(state);
  return saved;
}

export async function deleteSavedBusinessPlan(token, planId) {
  const user = requireDemoUser(token);
  assertRole(user, "entrepreneur");
  const state = loadState();
  state.savedBusinessPlans = state.savedBusinessPlans.filter(
    (p) => !(p.id === planId && p.user_id === user.id)
  );
  saveState(state);
  return { ok: true };
}

// ---------- PHASE 3 & 6: GEMINI API (SERVER-SIDE PROXY) ----------
async function postAiJson(path, body) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || "AI request failed. Please try again.");
  }
  return data;
}

export const aiParseOrderList = (payload) => postAiJson("/api/ai/parse-order", payload);
export const aiBusinessAnalyst = (payload) => postAiJson("/api/ai/business-analyst", payload);
export const aiGenerateBusinessPlan = (payload) => postAiJson("/api/ai/entrepreneur-plan", payload);
export const aiEntrepreneurChat = (payload) => postAiJson("/api/ai/entrepreneur-chat", payload);
export const aiRetailerBuddy = (payload) => postAiJson("/api/ai/retailer-buddy", payload);