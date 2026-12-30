const API_URL = "http://127.0.0.1:8000";

async function apiRequest(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || "Request failed");
  return data;
}

// Auth
export const registerUser = (formData) =>
  apiRequest("/auth/register", { method: "POST", body: formData });

export const loginUser = (credentials) =>
  apiRequest("/auth/login", { method: "POST", body: credentials });

export const getCurrentUser = (token) =>
  apiRequest("/auth/me", { token });

// Wholesale — Wholesaler
export const saveWholesalerProfile = (token, profile) =>
  apiRequest("/wholesale/profile", { method: "POST", body: profile, token });

export const addProduct = (token, product) =>
  apiRequest("/wholesale/products", { method: "POST", body: product, token });

export const getMyProducts = (token) =>
  apiRequest("/wholesale/products/mine", { token });

export const updateProduct = (token, productId, updates) =>
  apiRequest(`/wholesale/products/${productId}`, {
    method: "PATCH",
    body: updates,
    token,
  });

export const updateOrderStatus = (token, orderId, status) =>
  apiRequest(`/wholesale/orders/${orderId}/status`, {
    method: "PATCH",
    body: { status },
    token,
  });

// Wholesale — Retailer
export const discoverWholesalers = (token, { city = "", q = "" } = {}) => {
  const params = new URLSearchParams();
  if (city) params.set("city", city);
  if (q) params.set("q", q);
  const query = params.toString() ? `?${params.toString()}` : "";
  return apiRequest(`/wholesale/wholesalers${query}`, { token });
};

export const getWholesalerCatalogue = (token, wholesalerId) =>
  apiRequest(`/wholesale/wholesalers/${wholesalerId}/products`, { token });

export const createOrder = (token, order) =>
  apiRequest("/wholesale/orders", { method: "POST", body: order, token });

export const getOrders = (token) =>
  apiRequest("/wholesale/orders", { token });
// Billing & Invoices
export const generateInvoice = (token, orderId, items) =>
  apiRequest(`/wholesale/orders/${orderId}/invoice`, {
    method: "POST",
    body: { items },
    token,
  });

export const getInvoice = (token, orderId) =>
  apiRequest(`/wholesale/orders/${orderId}/invoice`, { token });
// Notifications
export const getNotifications = (token) =>
  apiRequest("/wholesale/notifications", { token });

export const markNotificationRead = (token, notificationId) =>
  apiRequest(`/wholesale/notifications/${notificationId}/read`, {
    method: "PATCH",
    token,
  });