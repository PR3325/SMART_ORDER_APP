import { useEffect, useState } from "react";
import { getCurrentUser, loginUser, registerUser } from "./api";
import RetailerDashboard from "./RetailerDashboard";
import WholesalerDashboard from "./WholesalerDashboard";

const ROLE_LABELS = {
  retailer: "Retailer",
  wholesaler: "Wholesaler",
  seller: "Homemade Product Seller",
  entrepreneur: "New Entrepreneur",
};

const DASHBOARD_CARDS = {
  retailer: [
    "Discover Wholesalers",
    "Create Grocery List (Type / OCR / Voice)",
    "My Orders & Invoices",
    "Homemade Products Marketplace",
  ],
  wholesaler: [
    "Incoming Retailer Orders",
    "Catalogue & Inventory",
    "Private Retailer Pricing",
    "Billing & Sales Analytics",
  ],
  seller: [
    "Add Homemade Product",
    "Manage Listings & Stock",
    "Incoming Direct Orders",
    "Order Status Updates",
  ],
  entrepreneur: [
    "AI Business Ideas",
    "Location-Based Suggestions",
    "Cost & Budget Breakdown",
    "Business Plan Drafts",
  ],
};

function Dashboard({ user, token, onLogout }) {
  const cards = DASHBOARD_CARDS[user.role] || [];
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between border-b bg-white px-6 py-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-indigo-600">SmartOrder</h1>
          <p className="text-xs text-slate-500">{ROLE_LABELS[user.role]} Dashboard</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right text-sm">
            <p className="font-medium">{user.name}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
          <button
            onClick={onLogout}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl p-6">
        <h2 className="mb-4 text-2xl font-semibold">Welcome, {user.name}</h2>
        {user.role === "wholesaler" ? (
          <WholesalerDashboard token={token} />
        ) : user.role === "retailer" ? (
          <RetailerDashboard token={token} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {cards.map((title) => (
              <div
                key={title}
                className="rounded-xl border bg-white p-5 shadow-sm transition hover:border-indigo-300"
              >
                <h3 className="font-semibold text-slate-800">{title}</h3>
                <p className="mt-1 text-sm text-slate-500">Coming up next.</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "retailer",
  });

  useEffect(() => {
    const token = localStorage.getItem("smartorder_token");
    if (!token) return;
    getCurrentUser(token)
      .then((u) => setUser(u))
      .catch(() => localStorage.removeItem("smartorder_token"));
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (isRegister) {
        await registerUser(form);
        setMessage("Account created! Please log in.");
        setIsRegister(false);
      } else {
        const data = await loginUser({
          email: form.email,
          password: form.password,
        });
        localStorage.setItem("smartorder_token", data.access_token);
        setUser(data.user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("smartorder_token");
    setUser(null);
  };

  if (user) {
    return (
      <Dashboard
        user={user}
        token={localStorage.getItem("smartorder_token")}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-md">
        <h1 className="text-center text-2xl font-bold text-indigo-600">
          SmartOrder
        </h1>
        <p className="mt-1 text-center text-sm text-slate-500">
          {isRegister ? "Create your account" : "Sign in to your dashboard"}
        </p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {isRegister && (
            <>
              <input
                name="name"
                placeholder="Full Name"
                value={form.name}
                onChange={handleChange}
                required
                className="w-full rounded-lg border px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <input
                name="phone"
                placeholder="Mobile Number"
                value={form.phone}
                onChange={handleChange}
                required
                className="w-full rounded-lg border px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <select
                name="role"
                value={form.role}
                onChange={handleChange}
                className="w-full rounded-lg border px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="retailer">Retailer</option>
                <option value="wholesaler">Wholesaler</option>
                <option value="seller">Homemade Product Seller</option>
                <option value="entrepreneur">New Entrepreneur</option>
              </select>
            </>
          )}

          <input
            name="email"
            type="email"
            placeholder="Email Address"
            value={form.email}
            onChange={handleChange}
            required
            className="w-full rounded-lg border px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            name="password"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            required
            className="w-full rounded-lg border px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? "Please wait..." : isRegister ? "Register" : "Login"}
          </button>
        </form>

        <button
          onClick={() => {
            setIsRegister(!isRegister);
            setError("");
            setMessage("");
          }}
          className="mt-4 w-full text-center text-sm text-indigo-600 hover:underline"
        >
          {isRegister
            ? "Already have an account? Login"
            : "Don't have an account? Register"}
        </button>
      </div>
    </div>
  );
}