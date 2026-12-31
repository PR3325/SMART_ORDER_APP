export const DOC_META = {
  title: "SmartOrder",
  subtitle: "AI-Powered Intelligent Wholesale Marketplace & Business Automation Platform",
  docType: "Complete Technical & Architecture Documentation Report",
  version: "v1.0.0",
  generatedDate: "December 30, 2026",
  repository: "PR3325/SMART_ORDER_APP",
  runtimeNote:
    "AI Studio Node.js 22 / Express 5 preview runtime with live server-side Gemini API proxy and client-side localStorage fallback for non-AI persistence.",
};

export const STATUS_LEGEND = [
  {
    key: "live",
    label: "Live Implemented",
    description:
      "Runs directly on the active Node.js / Express server or browser runtime (e.g., Gemini API proxy routes, React UI, Web Speech APIs, i18n, PDF generator).",
  },
  {
    key: "demo",
    label: "Preview / Fallback Demo Mode",
    description:
      "Simulated in-browser using localStorage (demoStore.js) when the external FastAPI + PostgreSQL server (127.0.0.1:8000) or external n8n webhooks are unreachable.",
  },
  {
    key: "target",
    label: "External / Production Target",
    description:
      "Reference architecture (PostgreSQL 16 via docker-compose.yml, FastAPI service, n8n webhooks, cloud TTS, SMS/WhatsApp) planned for production deployment.",
  },
];

export const ROLES_DATA = [
  {
    role: "Retailer",
    key: "retailer",
    capabilities:
      "Discover wholesalers by shop name/city, pin preferred wholesalers, browse active catalogues (without wholesale prices), submit typed/voice/handwritten photo grocery lists via AI Smart Order, chat by voice with SmartOrder Buddy, track order status, view smart reorder/expiry/seasonal alerts, and shop separately on the Homemade Marketplace.",
    sampleAccount: "Karthik Stores (retailer@smartorder.in)",
    status: "Live UI + Demo Store + Live AI",
  },
  {
    role: "Wholesaler",
    key: "wholesaler",
    capabilities:
      "Manage shop profile, perform full catalogue & inventory CRUD with quick +10 / -5 stock adjustments, reorder levels and optional expiry dates, process incoming retailer orders with one-click 'Mark Packed & Notify', keep private retailer rate books and offline billing notes, inspect Recharts BI analytics, query the AI Business Analyst, manage Automation Center rules, and buy from the separate Homemade Marketplace.",
    sampleAccount: "Murugan Agro Traders (wholesaler@smartorder.in)",
    status: "Live UI + Demo Store + Live AI",
  },
  {
    role: "Homemade Product Seller",
    key: "seller",
    capabilities:
      "Manage home-kitchen store profile, add/edit/delete homemade products with image URL, pack size, fixed public INR price and availability toggle, fulfill direct buyer orders (Placed -> Accepted -> Preparing -> Out for Delivery / Ready for Pickup -> Delivered / Cancelled), and inspect isolated seller automation logs.",
    sampleAccount: "Amma's Kitchen Coimbatore (seller@smartorder.in)",
    status: "Live UI + Demo Store",
  },
  {
    role: "New Entrepreneur",
    key: "entrepreneur",
    capabilities:
      "Enter Indian city/location, INR investment budget, and business interest area to generate structured Gemini business blueprints (3 tailored ideas, target customers, product lineup, INR cost breakdown, local marketing, 4-week launch plan), ask follow-up advisor questions, and save/compare plans.",
    sampleAccount: "Priya Ramesh (entrepreneur@smartorder.in)",
    status: "Live UI + Demo Store + Live AI",
  },
];

export const BUSINESS_RULES = [
  {
    rule: "No In-App Wholesale Price Negotiation",
    detail:
      "Retailers never see, request, or approve wholesale unit prices in SmartOrder. They submit quantity-only grocery lists; wholesalers pack items and click 'Mark Packed & Notify' to alert the retailer automatically. Private rate books stay hidden in the wholesaler's Private Records tab.",
    enforcement: "api.js strips prices from getWholesalerCatalogue(); server.js sets final_unit_price: null on orders and enforces no-negotiation instructions in Gemini system prompts.",
  },
  {
    rule: "Strict Role & Data Isolation",
    detail:
      "Every account only accesses its own workspace data. One wholesaler can never view another wholesaler's inventory, orders, private retailer rates, or billing notes. SmartOrder Buddy only receives the logged-in retailer's own records.",
    enforcement: "Role checks via assertRole() in api.js and requireRole() in server.js; owner_id / wholesaler_id / seller_id / owner_scope filters on every query.",
  },
  {
    rule: "Separate Homemade Products Marketplace",
    detail:
      "The Blinkit-style direct-to-consumer Homemade Store uses separate product records, cart state, fixed public INR pricing, single-seller cart enforcement, Cash on Delivery / Direct UPI on Delivery checkout, and independent order status history.",
    enforcement: "Dedicated state collections (homemadeProducts, homemadeOrders, sellerProfiles) and HomemadeMarketplace.jsx / SellerDashboard.jsx components.",
  },
  {
    rule: "Human-in-the-Loop AI Validation",
    detail:
      "AI never silently invents products or quantities, and never submits orders automatically. Unclear items or missing quantities are flagged as needs_review so the retailer can edit, confirm, or delete rows before adding to their grocery list.",
    enforcement: "Server-side matchItemToCatalogue() forces needs_review on missing qty/name or low confidence; UI blocks submission until resolved.",
  },
];

export const TECH_STACK = [
  { layer: "Frontend", tech: "React 19.1.0 + Vite 6.3.5", purpose: "Single-page application UI with modular role-based dashboards and fast dev middleware.", mode: "Live" },
  { layer: "Styling", tech: "Tailwind CSS 4.3.5 (@tailwindcss/vite)", purpose: "Utility-first responsive design, mobile-friendly tap targets, and @media print report styling.", mode: "Live" },
  { layer: "Icons & Charts", tech: "lucide-react 1.97.0 & Recharts 3.11.3", purpose: "Consistent UI iconography plus 14-day order trend and top-requested product bar charts.", mode: "Live" },
  { layer: "PDF Export", tech: "jspdf + jspdf-autotable + @media print", purpose: "Direct downloadable vector PDF report generation plus browser print-ready layout with page numbers.", mode: "Live" },
  { layer: "Backend Runtime", tech: "Node.js 22 + Express 5.1.0 (server.js)", purpose: "Serves Vite dev middleware / static dist/, REST mirror endpoints (/auth/*, /wholesale/*), and secure /api/ai/* proxy routes.", mode: "Live" },
  { layer: "Auth & Security", tech: "bcryptjs 3.0.2 & jsonwebtoken 9.0.2", purpose: "Password hashing and HS256 JWT tokens on server.js; demo token digest simulation in demoStore.js.", mode: "Live / Demo" },
  { layer: "Original Backend", tech: "FastAPI + SQLAlchemy (PR3325/SMART_ORDER_APP)", purpose: "Original Python REST backend target (note: backend/app/ is empty in this migrated preview workspace; api.js supports connecting to http://127.0.0.1:8000).", mode: "Target" },
  { layer: "Database / Infra", tech: "PostgreSQL 16 (docker-compose.yml)", purpose: "Containerized relational database definition (smartorder_db, port 5433:5432). Current preview uses in-memory Maps (server.js) + localStorage (demoStore.js).", mode: "Target / Demo" },
  { layer: "AI / LLM", tech: "@google/genai 3.12.0 (Gemini API)", purpose: "Server-side ai.interactions.create() calls using model 'gemini-helium' with structured JSON schemas and multimodal Vision input.", mode: "Live (needs key)" },
  { layer: "Voice (STT/TTS)", tech: "Web SpeechRecognition & speechSynthesis", purpose: "Zero-cost browser speech-to-text input and text-to-speech spoken replies synced to the selected regional language code.", mode: "Live (browser)" },
  { layer: "Localization", tech: "Custom React Context i18n (i18n.jsx)", purpose: "6 Indian languages (en-IN, ta-IN, hi-IN, te-IN, kn-IN, ml-IN) persisted in localStorage and synced with AI & voice.", mode: "Live" },
  { layer: "Linting", tech: "oxlint 1.0.0", purpose: "Fast static syntax and hook verification across backend/frontend/src and server.js.", mode: "Live" },
];

export const ARCHITECTURE_FLOW = `
  [ React 19 UI (App.jsx / Dashboards / SmartOrderBuddy / Docs) ]
         |
         +---> AI Requests (POST /api/ai/*) ------------------------------> [ Express 5 server.js ]
         |     (parse-order, business-analyst, entrepreneur-*, buddy)             |
         |                                                                        v
         |                                                         [ @google/genai SDK (gemini-helium) ]
         |                                                         (Requires GEMINI_API_KEY env secret)
         |
         +---> Data Requests (src/api.js)
                 |
                 +-- mode === "live" --> [ External FastAPI (127.0.0.1:8000) ] --> [ PostgreSQL 16 ]
                 |                          (2.5s timeout; auto-fallback on error)   (docker-compose.yml)
                 |
                 +-- mode === "demo" (default in preview) --> [ demoStore.js -> localStorage ]
                                                                ("smartorder_platform_state_v1")
                 (Note: Express server.js also mirrors /auth/* & /wholesale/* in memory.)
`.trim();

export const DATABASE_TABLES = [
  { table: "users", columns: "id, name, shop_label, email, phone, password_hash, role, city", notes: "All 4 roles (retailer, wholesaler, seller, entrepreneur). Server.js in-memory + demoStore.js.", status: "Demo + Server Mirror" },
  { table: "wholesaler_profiles", columns: "id, user_id, shop_name, city, address, pincode, description", notes: "Public wholesaler discovery metadata indexed by city and shop name.", status: "Demo + Server Mirror" },
  { table: "wholesaler_products", columns: "id, wholesaler_id, name, unit, category, stock_qty, reorder_level, expiry_date, is_active", notes: "Wholesaler catalogue & stock. Active subset returned to retailers without prices.", status: "Demo + Server Mirror" },
  { table: "preferred_wholesalers", columns: "retailer_id -> [wholesaler_user_id, ...]", notes: "Multi-wholesaler favorites per retailer.", status: "Demo Store Only" },
  { table: "orders", columns: "id, retailer_id, retailer_name, wholesaler_id, wholesaler_name, status, created_at", notes: "Statuses: placed, confirmed, packed, out_for_delivery, delivered, cancelled.", status: "Demo + Server Mirror" },
  { table: "order_items", columns: "id, order_id, product_id (nullable), product_name, requested_qty, unit, final_unit_price (null)", notes: "Supports both matched catalogue items and unmatched custom requests. No wholesale prices exposed.", status: "Demo + Server Mirror" },
  { table: "retailer_prices", columns: "id, wholesaler_id, retailer_id, product_id, unit_price, unit", notes: "STRICTLY wholesaler-only private negotiated rate book.", status: "Demo Store Only" },
  { table: "internal_notes (replaces invoices)", columns: "id, wholesaler_id, order_id, retailer_name, amount_inr, payment_status, note, created_at", notes: "Offline settlement & Tally reference log. server.js returns HTTP 501 for /orders/:id/invoice per no-in-app-billing rule.", status: "Demo Store Only" },
  { table: "notifications", columns: "id, user_id, title, message, kind, is_read, created_at", notes: "Per-user unread alert bell feed (wholesale, homemade, alert).", status: "Demo + Server Mirror" },
  { table: "seller_profiles", columns: "user_id, store_name, location, description", notes: "Separate seller storefront metadata for the Homemade Marketplace.", status: "Demo Store Only" },
  { table: "homemade_products", columns: "id, seller_id, seller_name, seller_location, name, description, pack_size, price_inr, image_url, category, available", notes: "Public fixed-price homemade goods (Murukku, Mixture, Pickle, Laddu, etc.).", status: "Demo Store Only" },
  { table: "homemade_orders", columns: "id, buyer_id, buyer_name, buyer_role, seller_id, fulfillment_type, delivery_address, payment_method, status, total_amount, items[]", notes: "Completely separate from wholesale orders. Single-seller cart rule enforced.", status: "Demo Store Only" },
  { table: "automation_rules & automation_log", columns: "rule: id, name, trigger, action, enabled | log: id, rule_id, event, target, owner_scope, status, created_at", notes: "In-app n8n-style event log scoped by owner_scope (user:<id>).", status: "Demo Store Only" },
  { table: "saved_business_plans", columns: "id, user_id, location, budget, interest, plan (JSON), created_at", notes: "Stores structured Gemini Entrepreneur blueprints per entrepreneur account.", status: "Demo Store Only" },
];

export const AI_ENDPOINTS = [
  {
    endpoint: "POST /api/ai/parse-order",
    clientFn: "aiParseOrderList() in api.js",
    uiFile: "AiSmartOrderPanel.jsx",
    model: "gemini-helium (store: false, thinking_level: 'low')",
    description:
      "Accepts messy text/voice transcript and/or handwritten photo (base64 JPEG/PNG/WebP/GIF). Enforces structured JSON schema { items: [{ product_name, quantity, unit, confidence, notes }], extraction_summary }. Runs server-side deterministic matchItemToCatalogue() before returning matched/unmatched/needs_review badges.",
  },
  {
    endpoint: "POST /api/ai/business-analyst",
    clientFn: "aiBusinessAnalyst() in api.js",
    uiFile: "WholesalerDashboard.jsx",
    model: "gemini-helium (store: false, thinking_level: 'low')",
    description:
      "Answers wholesaler questions grounded strictly in that wholesaler's KPIs, low-stock SKUs, 30-day expiry alerts, top-requested items, frequent retailers, and last 10 orders. Responds in the active language without inventing numbers or revealing other wholesalers.",
  },
  {
    endpoint: "POST /api/ai/entrepreneur-plan",
    clientFn: "aiGenerateBusinessPlan() in api.js",
    uiFile: "EntrepreneurDashboard.jsx",
    model: "gemini-helium (store: false, thinking_level: 'low')",
    description:
      "Generates a structured JSON starter blueprint tailored to Indian city/location, INR budget, and interest area: title, summary, 3 business ideas, target customers, product lineup, realistic INR cost breakdown, local marketing ideas, and 4-week launch plan.",
  },
  {
    endpoint: "POST /api/ai/entrepreneur-chat",
    clientFn: "aiEntrepreneurChat() in api.js",
    uiFile: "EntrepreneurDashboard.jsx",
    model: "gemini-helium (store: false, thinking_level: 'low')",
    description:
      "Context-aware follow-up Q&A grounded in the entrepreneur's generated/saved plan context and last 6 chat turns, responding in the selected language.",
  },
  {
    endpoint: "POST /api/ai/retailer-buddy",
    clientFn: "aiRetailerBuddy() in api.js",
    uiFile: "SmartOrderBuddy.jsx",
    model: "gemini-helium (store: false, thinking_level: 'low')",
    description:
      "Voice-first friendly shopkeeper companion returning JSON { reply, action_title, suggested_items: [{ product_name, quantity, unit, needs_review }] }. Strictly sanitizes retailerContext to prevent leaking wholesale prices or other users' data.",
  },
];

export const ORDERING_AGENT_FLOW = `
  1. INPUT (Text / Voice [en-IN..ml-IN] / Handwritten Photo JPEG|PNG|WebP)
       |
       v
  2. GEMINI EXTRACTION (POST /api/ai/parse-order -> gemini-helium JSON Schema)
     - Keeps product_name in clean English for catalogue matching
     - Sets quantity=null & confidence="low" if unclear (never invents)
     - Writes extraction_summary & notes in user's selected language
       |
       v
  3. DETERMINISTIC CATALOGUE MATCHING (server.js -> matchItemToCatalogue())
     - Exact match = 1.00 | Substring match >= 0.75 | Token overlap >= 0.45
     - Missing name / null qty / confidence="low"  -->  needs_review (amber)
     - Best score >= 0.72                            -->  matched (emerald)
     - Best score 0.45 - 0.71                        -->  needs_review (amber)
     - Score < 0.45                                  -->  unmatched (slate custom)
       |
       v
  4. HUMAN REVIEW (Editable table in AiSmartOrderPanel.jsx)
     - Retailer edits name/qty/unit or deletes unclear rows
     - "Add Reviewed Items to List" disabled while any row lacks qty/name
       |
       v
  5. READY TO SUBMIT (Merged into Draft Grocery List -> Retailer submits order)
`.trim();

export const BUDDY_FLOW = `
  [ Tap Floating "Talk to Assistant" Button (Retailer Dashboard, all tabs) ]
       |
       v
  [ Tap Large Mic Button (or Quick Prompt / Text Input) ]
       |
       v
  [ Browser SpeechRecognition (recognition.lang = active i18n code) ]
       |
       v
  [ Strictly Scoped Context Builder (SmartOrderBuddy.jsx) ]
     Included: shop_name, city, preferred_wholesalers, own my_orders (last 10),
               own unread_notifications (6), own recent_items (12)
     Excluded: wholesale prices, other retailers, private rate books, seller data
       |
       v
  [ POST /api/ai/retailer-buddy -> server.js sanitizer -> gemini-helium ]
     Enforces: warm simple companion tone, selected language,
               no-price-negotiation reminder, human-in-the-loop action card
       |
       v
  [ UI Renders Spoken Reply + Editable Action Card (if ordering/reordering) ]
     - Optional auto Read Aloud via window.speechSynthesis (matching lang code)
     - User edits qty/name and taps "Send to Grocery List" before submission
`.trim();

export const AUTOMATION_WORKFLOWS = [
  {
    id: "rule_wholesale_order_placed",
    trigger: "New wholesale order placed",
    inAppAction: "Push notification to assigned wholesaler + logAutomationEvent() in demoStore.js",
    currentMode: "In-App (localStorage demoStore)",
    n8nMapping: "POST /webhooks/order-placed -> Lookup wholesaler -> Send WhatsApp/SMS/Email + Push alert -> Log delivery receipt",
  },
  {
    id: "rule_order_status_updated",
    trigger: "Wholesaler clicks 'Mark Packed & Notify' or changes order status",
    inAppAction: "Push notification to retailer (live in server.js /wholesale/orders/:id/status AND demoStore.js) + Automation Log entry",
    currentMode: "Live server.js + In-App Demo",
    n8nMapping: "POST /webhooks/order-status -> Format regional language message -> Dispatch WhatsApp/SMS to retailer",
  },
  {
    id: "rule_low_stock_alert",
    trigger: "Product stock_qty drops to or below reorder_level",
    inAppAction: "Low-stock alert notification for wholesaler + logAutomationEvent() when adding or updating products",
    currentMode: "In-App (localStorage demoStore)",
    n8nMapping: "POST /webhooks/low-stock -> Daily digest / instant Slack or WhatsApp alert + optional supplier draft PO",
  },
  {
    id: "rule_homemade_order_events",
    trigger: "Homemade order placed or seller changes status",
    inAppAction: "Isolated notification to seller (on place) or buyer (on status change) + Automation Log entry",
    currentMode: "In-App (localStorage demoStore)",
    n8nMapping: "POST /webhooks/homemade-order -> Send order ticket to seller & live pickup/delivery SMS to buyer",
  },
];

export const I18N_LANGUAGES = [
  { code: "en-IN", language: "English", scriptLabel: "English", syncTargets: "UI, SpeechRecognition, speechSynthesis, Gemini prompt" },
  { code: "ta-IN", language: "Tamil", scriptLabel: "Tamil (தமிழ்)", syncTargets: "UI, SpeechRecognition, speechSynthesis, Gemini prompt" },
  { code: "hi-IN", language: "Hindi", scriptLabel: "Hindi (हिन्दी)", syncTargets: "UI, SpeechRecognition, speechSynthesis, Gemini prompt" },
  { code: "te-IN", language: "Telugu", scriptLabel: "Telugu (తెలుగు)", syncTargets: "UI, SpeechRecognition, speechSynthesis, Gemini prompt" },
  { code: "kn-IN", language: "Kannada", scriptLabel: "Kannada (ಕನ್ನಡ)", syncTargets: "UI, SpeechRecognition, speechSynthesis, Gemini prompt" },
  { code: "ml-IN", language: "Malayalam", scriptLabel: "Malayalam (മലയാളം)", syncTargets: "UI, SpeechRecognition, speechSynthesis, Gemini prompt" },
];

export const FOLDER_STRUCTURE = `
SMART_ORDER_APP/
|-- package.json                          # Root scripts (dev, build, start, lint) & dependencies
|-- server.js                             # Express 5 server: Gemini /api/ai/* proxy, JWT/bcrypt mirror, Vite middleware
|-- docker-compose.yml                    # PostgreSQL 16 service definition (port 5433:5432, smartorder_db)
|-- .env.example                          # Environment variables template (DATABASE_URL, SECRET_KEY, GEMINI_API_KEY)
|-- metadata.json                         # App metadata & MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API declaration
|-- backend/
|   |-- app/                              # Empty after Node.js migration (original FastAPI target location)
|   +-- frontend/
|       |-- vite.config.js                # Vite config (root: backend/frontend, outDir: ../../dist)
|       |-- index.html                    # Entry HTML document
|       |-- public/images/                # wholesale_hero.jpg, murukku.jpg, mixture.jpg, mango_pickle.jpg, motichoor_laddu.jpg
|       +-- src/
|           |-- main.jsx                  # Wraps <App /> in <LanguageProvider>
|           |-- index.css                 # Tailwind CSS v4 @import + theme tokens + @media print PDF rules
|           |-- App.jsx                   # Auth/Demo Login screen, DashboardShell, sidebar, header, Docs PDF button
|           |-- api.js                    # Dual-mode API layer (live FastAPI fallback -> demoStore) + AI proxy helpers
|           |-- demoStore.js              # Seeded Coimbatore state & localStorage persistence helpers
|           |-- i18n.jsx                  # 6-language dictionary, LanguageProvider, LanguageSelector, speakText/stopSpeaking
|           |-- RetailerDashboard.jsx     # Discovery, ordering, order tracking, smart alerts, Homemade tab, Buddy mount
|           |-- WholesalerDashboard.jsx   # Orders, inventory CRUD, private records, Recharts BI, AI Analyst, automations
|           |-- data/
|           |   +-- projectDocsData.js    # Single source of truth for Project Documentation & PDF export
|           |-- utils/
|           |   +-- generateDocumentationPdf.js  # Direct vector PDF exporter (jspdf + jspdf-autotable)
|           +-- components/
|               |-- AiSmartOrderPanel.jsx        # Phase 3 text/voice/photo extraction + LangGraph-style step tracker
|               |-- SmartOrderBuddy.jsx          # Floating voice-first multilingual retailer companion & action cards
|               |-- HomemadeMarketplace.jsx      # Separate Blinkit-style buyer grid & single-seller cart
|               |-- SellerDashboard.jsx          # Homemade seller profile, listings CRUD & direct orders
|               |-- EntrepreneurDashboard.jsx    # Guided Gemini business plan generator & advisor chat
|               |-- AutomationCenterPanel.jsx    # Event-driven rule toggles & owner-scoped execution log
|               |-- UiPrimitives.jsx             # StatusLabel (i18n), NotificationsBell, SafeImage, SettingsModal, Toast
|               +-- ProjectDocumentationPage.jsx # Print-ready documentation page with Download PDF / Print actions
`.trim();

export const PRODUCTION_ROADMAP = [
  {
    area: "Database & Backend Persistence",
    current: "In-memory Maps (server.js) & browser localStorage (demoStore.js)",
    target: "Deploy PostgreSQL 16 (via docker-compose.yml / managed Cloud SQL) and wire real FastAPI/SQLAlchemy or Prisma/Drizzle models with migrations and indexed queries.",
    priority: "High",
  },
  {
    area: "Authentication & Security",
    current: "HS256 JWT + bcryptjs in server.js; local digest in demoStore.js",
    target: "Enforce strong SECRET_KEY from secret manager, HTTP-only secure cookies / refresh tokens, rate limiting, and server-side RBAC on every endpoint including Homemade & Private Records.",
    priority: "High",
  },
  {
    area: "Gemini API Key & Observability",
    current: "Server-side GEMINI_API_KEY env var (returns HTTP 503 when unset)",
    target: "Configure GEMINI_API_KEY in production secrets, add per-user quotas, structured error logging, and response latency monitoring.",
    priority: "High",
  },
  {
    area: "Live n8n Event-Driven Webhooks",
    current: "In-app Automation Center toggles & localStorage event log",
    target: "Emit signed HTTP webhooks on order placement, status updates, low-stock thresholds, and homemade order events directly to a hosted n8n instance with retry queues.",
    priority: "Medium",
  },
  {
    area: "SMS / WhatsApp / Push Notifications",
    current: "In-app Notifications Bell polling/refresh",
    target: "Connect n8n workflows to WhatsApp Business API, Twilio/MSG91 SMS, and Web Push (FCM) for instant 'Mark Packed & Notify' alerts in regional languages.",
    priority: "Medium",
  },
  {
    area: "Cloud Regional TTS & Voice",
    current: "Browser Web SpeechRecognition & speechSynthesis (quality varies by OS)",
    target: "Add server-side cloud TTS/STT fallback (e.g., Google Cloud Text-to-Speech / Chirp) for consistently natural Tamil, Hindi, Telugu, Kannada, and Malayalam voices across all phones.",
    priority: "Medium",
  },
  {
    area: "Image Storage & CDN",
    current: "Static /images/*.jpg assets & external URL / base64 inputs",
    target: "Store homemade product photos and temporary handwritten list scans in signed cloud object storage (S3/GCS) with automatic expiry cleanup for list scans.",
    priority: "Low",
  },
];

export const LOCAL_STORAGE_KEYS = [
  { key: "smartorder_platform_state_v1", purpose: "Full seeded demo database (users, profiles, products, orders, private records, homemade marketplace, notifications, automation log, saved plans)." },
  { key: "smartorder_connection_mode", purpose: "Stores 'demo' (default) or 'live' external FastAPI backend mode." },
  { key: "smartorder_fastapi_url", purpose: "Optional base URL for external FastAPI server (default: http://127.0.0.1:8000)." },
  { key: "smartorder_token", purpose: "Active session token (demo_token_<id> or live JWT)." },
  { key: "smartorder_lang", purpose: "Selected i18n language code (en-IN, ta-IN, hi-IN, te-IN, kn-IN, ml-IN)." },
  { key: "smartorder_buddy_tts", purpose: "Persists SmartOrder Buddy Read Aloud speaker toggle ('true' / 'false')." },
];
