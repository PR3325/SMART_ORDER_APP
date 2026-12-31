import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import bcrypt from "bcryptjs";
import express from "express";
import jwt from "jsonwebtoken";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const TOKEN_EXPIRE_HOURS = 24;
const SECRET_KEY = process.env.SECRET_KEY || crypto.randomBytes(32).toString("hex");

// Shared server-side Gemini client
const geminiApiKey = process.env.GEMINI_API_KEY || "";
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  : null;

const VALID_ROLES = new Set(["retailer", "wholesaler", "seller", "entrepreneur"]);
const VALID_ORDER_STATUSES = new Set([
  "placed",
  "confirmed",
  "packed",
  "out_for_delivery",
  "delivered",
  "cancelled",
]);
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const LANGUAGE_NAMES = {
  "en-IN": "English",
  "ta-IN": "Tamil (தமிழ்)",
  "hi-IN": "Hindi (हिन्दी)",
  "te-IN": "Telugu (తెలుగు)",
  "kn-IN": "Kannada (ಕನ್ನಡ)",
  "ml-IN": "Malayalam (മലയാളം)",
};

function resolveLanguageName(code) {
  return LANGUAGE_NAMES[code] || "English";
}

// Minimal in-memory backend mirror for live Express mode
let nextUserId = 1;
let nextProfileId = 1;
let nextProductId = 1;
let nextOrderId = 1;
let nextOrderItemId = 1;
let nextNotificationId = 1;

const users = new Map();
const wholesalerProfiles = new Map();
const products = new Map();
const orders = new Map();
const notifications = new Map();

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

function isNonEmptyString(val) {
  return typeof val === "string" && val.trim().length > 0;
}

function isValidEmail(val) {
  return typeof val === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

function parsePositiveInt(val) {
  if (!/^\d+$/.test(String(val))) return null;
  const num = Number(val);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function toFiniteNumber(val, fallback = NaN) {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
}

function createAccessToken(userId, role) {
  return jwt.sign({ sub: String(userId), role }, SECRET_KEY, {
    algorithm: "HS256",
    expiresIn: `${TOKEN_EXPIRE_HOURS}h`,
  });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ detail: "Not authenticated" });
  }
  const token = header.slice(7).trim();
  if (!token) {
    return res.status(401).json({ detail: "Not authenticated" });
  }
  try {
    const payload = jwt.verify(token, SECRET_KEY, { algorithms: ["HS256"] });
    const userId = parsePositiveInt(payload.sub);
    if (!userId) return res.status(401).json({ detail: "Invalid or expired token" });
    const user = users.get(userId);
    if (!user) return res.status(401).json({ detail: "User not found" });
    req.currentUser = user;
    next();
  } catch {
    return res.status(401).json({ detail: "Invalid or expired token" });
  }
}

function requireRole(user, role, res) {
  if (user.role !== role) {
    res.status(403).json({ detail: `Only ${role} accounts can access this` });
    return false;
  }
  return true;
}

function normalizeToken(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchItemToCatalogue(item, catalogue) {
  const rawName = isNonEmptyString(item.product_name) ? item.product_name.trim() : "";
  const qty =
    item.quantity === null || item.quantity === undefined || item.quantity === ""
      ? null
      : Number(item.quantity);
  const validQty = qty !== null && Number.isFinite(qty) && qty > 0 ? qty : null;
  const rawUnit = isNonEmptyString(item.unit) ? item.unit.trim() : "";
  const conf = ["high", "medium", "low"].includes(item.confidence)
    ? item.confidence
    : "low";

  const normQuery = normalizeToken(rawName);
  let bestProduct = null;
  let bestScore = 0;

  if (normQuery && Array.isArray(catalogue)) {
    for (const prod of catalogue) {
      if (!prod || !isNonEmptyString(prod.name)) continue;
      const normProd = normalizeToken(prod.name);
      if (normProd === normQuery) {
        bestProduct = prod;
        bestScore = 1;
        break;
      }
      if (normProd.includes(normQuery) || normQuery.includes(normProd)) {
        const score = Math.min(normQuery.length, normProd.length) / Math.max(normQuery.length, normProd.length);
        const adjusted = Math.max(0.75, score);
        if (adjusted > bestScore) {
          bestScore = adjusted;
          bestProduct = prod;
        }
        continue;
      }
      // Token overlap score
      const qTokens = normQuery.split(" ").filter((t) => t.length >= 2);
      const pTokens = new Set(normProd.split(" ").filter((t) => t.length >= 2));
      if (qTokens.length > 0 && pTokens.size > 0) {
        let overlap = 0;
        for (const t of qTokens) {
          for (const pt of pTokens) {
            if (pt === t || pt.startsWith(t) || t.startsWith(pt)) {
              overlap++;
              break;
            }
          }
        }
        const ratio = overlap / Math.max(qTokens.length, pTokens.size);
        if (ratio > bestScore && ratio >= 0.45) {
          bestScore = ratio;
          bestProduct = prod;
        }
      }
    }
  }

  let match_status = "unmatched";
  let reason = "";

  if (!rawName || validQty === null || conf === "low") {
    match_status = "needs_review";
    if (!rawName) reason = "Product name is unclear";
    else if (validQty === null) reason = "Quantity is missing or unclear";
    else reason = item.notes || "Low extraction confidence — please confirm";
  } else if (bestProduct && bestScore >= 0.72) {
    match_status = "matched";
    reason = `Matched to catalogue item "${bestProduct.name}"`;
  } else if (bestProduct && bestScore >= 0.45) {
    match_status = "needs_review";
    reason = `Possible match: "${bestProduct.name}" — please verify`;
  } else {
    match_status = "unmatched";
    reason = "Not found in wholesaler catalogue (will submit as custom request)";
  }

  return {
    product_name: bestProduct && match_status === "matched" ? bestProduct.name : rawName,
    original_name: rawName,
    quantity: validQty,
    unit: rawUnit || (bestProduct ? bestProduct.unit : "kg"),
    confidence: conf,
    notes: typeof item.notes === "string" ? item.notes.trim() : "",
    match_status,
    matched_product_id: bestProduct ? bestProduct.id : null,
    matched_product_name: bestProduct ? bestProduct.name : null,
    reason,
  };
}

function handleGeminiError(err, res) {
  const status = err?.status || err?.statusCode || 500;
  const rawMessage = String(err?.message || "AI service error");
  if (rawMessage.includes("API_KEY_INVALID") || status === 400) {
    return res.status(400).json({
      detail: "Gemini API key is invalid or rejected. Please verify it in Settings > Secrets.",
      code: "GEMINI_INVALID_KEY",
    });
  }
  if (rawMessage.includes("PERMISSION_DENIED") || status === 403) {
    return res.status(403).json({
      detail: "Permission denied by Gemini API. Check your API key in Settings > Secrets.",
      code: "GEMINI_PERMISSION_DENIED",
    });
  }
  if (rawMessage.includes("RESOURCE_EXHAUSTED") || status === 429) {
    return res.status(429).json({
      detail: "Gemini API rate limit or quota reached. Please try again shortly.",
      code: "GEMINI_QUOTA",
    });
  }
  return res.status(502).json({
    detail: "Unable to complete Gemini request right now. Please try again.",
    code: "GEMINI_UPSTREAM",
  });
}

function requireGeminiClient(res) {
  if (!ai) {
    res.status(503).json({
      detail:
        "Gemini API key is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets to enable live AI generation.",
      code: "GEMINI_MISSING_KEY",
    });
    return null;
  }
  return ai;
}

const app = express();
app.disable("x-powered-by");

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    message: "SmartOrder preview server is running",
    gemini_configured: Boolean(ai),
  });
});

// ---- AI Proxy Routes (Gemini API — server-side only) ----
const aiRouter = express.Router();
aiRouter.use(express.json({ limit: "10mb" }));

// Phase 3: AI Smart Order Extraction (Text + Handwritten Photo Vision + Multilingual)
aiRouter.post("/parse-order", async (req, res) => {
  const client = requireGeminiClient(res);
  if (!client) return;

  const { text = "", imageBase64 = "", imageMimeType = "", catalogue = [], language = "en-IN" } = req.body || {};
  const langName = resolveLanguageName(language);
  const hasText = isNonEmptyString(text);
  const hasImage = isNonEmptyString(imageBase64);

  if (!hasText && !hasImage) {
    return res.status(400).json({ detail: "Provide typed/voice text or upload a grocery list image." });
  }
  if (hasImage && !ALLOWED_IMAGE_MIME_TYPES.has(imageMimeType)) {
    return res.status(400).json({ detail: "Unsupported image format. Upload JPEG, PNG, or WebP." });
  }

  const safeCatalogue = Array.isArray(catalogue)
    ? catalogue.slice(0, 120).map((p) => ({
        id: p.id,
        name: String(p.name || "").slice(0, 80),
        unit: String(p.unit || "kg").slice(0, 20),
        category: String(p.category || "General").slice(0, 40),
      }))
    : [];

  const systemInstruction = [
    "You are SmartOrder's grocery list extraction agent for Indian wholesale orders.",
    "Strictly follow human-in-the-loop safety rules:",
    "1. Extract ONLY items explicitly present in the user's text or handwritten photo (input may be in English, Tamil, Hindi, Telugu, Kannada, Malayalam, or mixed Tanglish/Hinglish).",
    "2. Map product_name to clean standard English catalogue names whenever recognizable so deterministic catalogue matching works accurately.",
    "3. NEVER invent products or quantities. If a quantity is missing, smudged, or ambiguous, set quantity to null and confidence to 'low'.",
    "4. Normalize Indian units cleanly (kg, g, litre, L, packet, box, tin, bag, jar, pcs). If unit is missing, leave empty string ''.",
    "5. Do NOT include any prices or monetary amounts.",
    `6. Write extraction_summary and any notes in ${langName}.`,
  ].join("\n");

  const promptText = `Wholesaler catalogue reference:\n${JSON.stringify(safeCatalogue)}\n\n${
    hasText ? `Order text / voice transcript:\n"""\n${text.trim().slice(0, 3000)}\n"""\n` : ""
  }${hasImage ? "Also extract every readable grocery line item from the attached handwritten or printed list image." : ""}`;

  const inputBlocks = [];
  if (hasImage) {
    const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
    inputBlocks.push({
      type: "image",
      mime_type: imageMimeType,
      data: cleanBase64,
    });
  }
  inputBlocks.push({ type: "text", text: promptText });

  try {
    const interaction = await client.interactions.create({
      model: "gemini-helium",
      system_instruction: systemInstruction,
      input: inputBlocks,
      generation_config: { thinking_level: "low" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  product_name: { type: "string" },
                  quantity: { type: ["number", "null"] },
                  unit: { type: "string" },
                  confidence: { type: "string", enum: ["high", "medium", "low"] },
                  notes: { type: "string" },
                },
                required: ["product_name", "quantity", "unit", "confidence"],
              },
            },
            extraction_summary: { type: "string" },
          },
          required: ["items"],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{"items":[]}');
    const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
    const matchedItems = rawItems.map((item) => matchItemToCatalogue(item, safeCatalogue));

    return res.json({
      items: matchedItems,
      extraction_summary: parsed.extraction_summary || `Extracted ${matchedItems.length} item(s).`,
      stats: {
        total: matchedItems.length,
        matched: matchedItems.filter((i) => i.match_status === "matched").length,
        unmatched: matchedItems.filter((i) => i.match_status === "unmatched").length,
        needs_review: matchedItems.filter((i) => i.match_status === "needs_review").length,
      },
    });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// Phase 6: AI Business Analyst Agent (Wholesaler-only context)
aiRouter.post("/business-analyst", async (req, res) => {
  const client = requireGeminiClient(res);
  if (!client) return;

  const { question, storeContext = {}, history = [], language = "en-IN" } = req.body || {};
  const langName = resolveLanguageName(language);
  if (!isNonEmptyString(question)) {
    return res.status(400).json({ detail: "Please enter a question for the business analyst." });
  }

  const safeHistory = Array.isArray(history)
    ? history.slice(-6).map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        text: String(m.text || "").slice(0, 1000),
      }))
    : [];

  const systemInstruction = [
    "You are SmartOrder's AI Business Analyst for an Indian wholesale distributor.",
    "Answer concisely, practically, and accurately using ONLY the provided store snapshot (orders, inventory, low-stock items, expiry dates, frequent retailers).",
    "Do NOT invent order counts, prices, or retailer records that are not in the data.",
    "Never reveal private data about other wholesalers or suggest in-app wholesale price negotiation.",
    "Use clear short bullet points and specific numbers (quantities, days to expiry, order counts) when helpful.",
    `Respond strictly in ${langName}.`,
  ].join("\n");

  const transcriptText = safeHistory.length
    ? `Recent conversation:\n${safeHistory.map((m) => `${m.role}: ${m.text}`).join("\n")}\n\n`
    : "";

  const prompt = `Wholesaler Store Snapshot:\n${JSON.stringify(storeContext).slice(0, 14000)}\n\n${transcriptText}Current question: ${question.trim().slice(0, 1500)}`;

  try {
    const interaction = await client.interactions.create({
      model: "gemini-helium",
      system_instruction: systemInstruction,
      input: prompt,
      generation_config: { thinking_level: "low" },
      store: false,
    });
    return res.json({
      answer: interaction.output_text?.trim() || "No insight returned.",
    });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// Phase 6: AI Entrepreneur Assistant Agent
aiRouter.post("/entrepreneur-plan", async (req, res) => {
  const client = requireGeminiClient(res);
  if (!client) return;

  const { location, budget, interest, question = "", language = "en-IN" } = req.body || {};
  const langName = resolveLanguageName(language);
  if (!isNonEmptyString(location) || !isNonEmptyString(budget) || !isNonEmptyString(interest)) {
    return res.status(400).json({ detail: "Location, investment budget, and interest area are required." });
  }

  const systemInstruction = [
    "You are SmartOrder's AI Entrepreneur Advisor specializing in Indian hyperlocal retail, wholesale distribution, and homemade food/FMCG businesses.",
    "Produce realistic, practical, locally relevant business plans tailored to the specified Indian city/location, INR budget, and interest area.",
    "Keep cost estimates realistic in INR so the sum of cost_breakdown roughly aligns with the provided budget.",
    "Never use hype or fabricated success scores.",
    `Write all user-facing text fields inside the JSON strictly in ${langName}.`,
  ].join("\n");

  const prompt = [
    `Location: ${location.trim().slice(0, 120)}`,
    `Investment Budget: ${budget.trim().slice(0, 80)}`,
    `Interest Area: ${interest.trim().slice(0, 200)}`,
    isNonEmptyString(question) ? `Specific question / focus: ${question.trim().slice(0, 800)}` : "",
    "Generate a structured starter business blueprint with 3 tailored ideas, target customer segments, suggested product lineup, realistic INR startup cost breakdown, practical local marketing ideas, and a step-by-step launch plan.",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const interaction = await client.interactions.create({
      model: "gemini-helium",
      system_instruction: systemInstruction,
      input: prompt,
      generation_config: { thinking_level: "low" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            summary: { type: "string" },
            ideas: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  concept: { type: "string" },
                  why_it_fits: { type: "string" },
                  estimated_startup: { type: "string" },
                },
                required: ["name", "concept", "why_it_fits", "estimated_startup"],
              },
            },
            target_customers: {
              type: "array",
              items: { type: "string" },
            },
            suggested_products: {
              type: "array",
              items: { type: "string" },
            },
            cost_breakdown: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  item: { type: "string" },
                  amount_inr: { type: "string" },
                  note: { type: "string" },
                },
                required: ["item", "amount_inr"],
              },
            },
            marketing_ideas: {
              type: "array",
              items: { type: "string" },
            },
            action_plan: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  phase: { type: "string" },
                  timeframe: { type: "string" },
                  steps: { type: "string" },
                },
                required: ["phase", "timeframe", "steps"],
              },
            },
          },
          required: [
            "title",
            "summary",
            "ideas",
            "target_customers",
            "suggested_products",
            "cost_breakdown",
            "marketing_ideas",
            "action_plan",
          ],
        },
      },
    });

    const plan = JSON.parse(interaction.output_text?.trim() || "{}");
    return res.json({ plan });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// Phase 6: Entrepreneur follow-up chat
aiRouter.post("/entrepreneur-chat", async (req, res) => {
  const client = requireGeminiClient(res);
  if (!client) return;

  const { question, planContext = {}, history = [], language = "en-IN" } = req.body || {};
  const langName = resolveLanguageName(language);
  if (!isNonEmptyString(question)) {
    return res.status(400).json({ detail: "Please type a question." });
  }

  const safeHistory = Array.isArray(history)
    ? history.slice(-6).map((m) => `${m.role === "assistant" ? "Advisor" : "User"}: ${String(m.text || "").slice(0, 800)}`)
    : [];

  try {
    const interaction = await client.interactions.create({
      model: "gemini-helium",
      system_instruction:
        `You are SmartOrder's AI Entrepreneur Advisor for Indian small businesses. Give concise, actionable advice grounded in the user's location, budget, and business plan context. Respond strictly in ${langName}.`,
      input: `Context: ${JSON.stringify(planContext).slice(0, 5000)}\n\n${safeHistory.join("\n")}\n\nUser: ${question.trim().slice(0, 1200)}`,
      generation_config: { thinking_level: "low" },
      store: false,
    });
    return res.json({ answer: interaction.output_text?.trim() || "No response returned." });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

// Add-On: SmartOrder Buddy — Voice-First Multilingual Retailer Companion
aiRouter.post("/retailer-buddy", async (req, res) => {
  const client = requireGeminiClient(res);
  if (!client) return;

  const { message, language = "en-IN", retailerContext = {}, history = [] } = req.body || {};
  const langName = resolveLanguageName(language);
  if (!isNonEmptyString(message)) {
    return res.status(400).json({ detail: "Please speak or type a message." });
  }

  // Strictly sanitize context so no wholesale price or other retailer data can slip in
  const safeContext = {
    shop_name: String(retailerContext.shop_name || "Retailer").slice(0, 100),
    city: String(retailerContext.city || "").slice(0, 80),
    preferred_wholesalers: Array.isArray(retailerContext.preferred_wholesalers)
      ? retailerContext.preferred_wholesalers.slice(0, 10).map((w) => String(w || "").slice(0, 80))
      : [],
    my_orders: Array.isArray(retailerContext.my_orders)
      ? retailerContext.my_orders.slice(0, 10).map((o) => ({
          id: o.id,
          wholesaler: String(o.wholesaler || "").slice(0, 80),
          status: String(o.status || "").slice(0, 40),
          created_at: String(o.created_at || "").slice(0, 40),
          items: Array.isArray(o.items)
            ? o.items.slice(0, 20).map((i) => ({
                product_name: String(i.product_name || "").slice(0, 80),
                requested_qty: Number(i.requested_qty) || 0,
                unit: String(i.unit || "kg").slice(0, 20),
              }))
            : [],
        }))
      : [],
    unread_notifications: Array.isArray(retailerContext.unread_notifications)
      ? retailerContext.unread_notifications.slice(0, 8).map((n) => ({
          title: String(n.title || "").slice(0, 100),
          message: String(n.message || "").slice(0, 200),
        }))
      : [],
    recent_items: Array.isArray(retailerContext.recent_items)
      ? retailerContext.recent_items.slice(0, 15).map((r) => ({
          name: String(r.name || "").slice(0, 80),
          last_qty: Number(r.last_qty) || null,
          unit: String(r.unit || "kg").slice(0, 20),
        }))
      : [],
  };

  const safeHistory = Array.isArray(history)
    ? history.slice(-6).map((m) => ({
        role: m.role === "assistant" ? "Buddy" : "Retailer",
        text: String(m.text || "").slice(0, 800),
      }))
    : [];

  const systemInstruction = [
    `You are "SmartOrder Buddy", a warm, respectful, simple, friendly voice-first companion for an Indian local grocery shopkeeper (kirana store owner).`,
    `ALWAYS respond strictly in ${langName}.`,
    "Keep replies natural, warm, concise (2 to 4 short sentences max), and easy to read aloud with speech synthesis — avoid markdown tables, asterisks, bullets, or heavy jargon.",
    "STRICT PRIVACY: Use ONLY the provided retailer context (their own orders, statuses, preferred wholesalers, notifications, and recent items). Never mention or invent other retailers' data.",
    "NO PRICE NEGOTIATION RULE: If the retailer asks about wholesale prices, rates, quotes, discounts, or billing approvals, politely remind them in their language that SmartOrder sends grocery lists directly to the wholesaler to pack and notify without in-app rate negotiation.",
    "FRIENDLY COMPANION MODE: You can help with order status, reorder reminders, grocery lists, daily shop tips, AND also enjoy warm casual small talk during slow shop hours (chai, weather, shop morale, greetings).",
    "ACTION CARDS (HUMAN-IN-THE-LOOP): Whenever the retailer asks to build a grocery list, add items, or reorder last time's items, populate suggested_items with clear standard English product_name, quantity (number or null if unclear), unit, and needs_review (true if quantity is missing/unclear). NEVER invent quantities that were not stated or present in recent orders! For casual chat or status checks, leave suggested_items as an empty array [].",
  ].join("\n");

  const prompt = [
    `Logged-in Retailer Context (strictly private to this user):\n${JSON.stringify(safeContext)}`,
    safeHistory.length
      ? `Recent conversation:\n${safeHistory.map((m) => `${m.role}: ${m.text}`).join("\n")}`
      : "",
    `Retailer says: "${message.trim().slice(0, 1200)}"`,
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const interaction = await client.interactions.create({
      model: "gemini-helium",
      system_instruction: systemInstruction,
      input: prompt,
      generation_config: { thinking_level: "low" },
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            reply: { type: "string" },
            action_title: { type: "string" },
            suggested_items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  product_name: { type: "string" },
                  quantity: { type: ["number", "null"] },
                  unit: { type: "string" },
                  needs_review: { type: "boolean" },
                },
                required: ["product_name", "quantity", "unit", "needs_review"],
              },
            },
          },
          required: ["reply", "suggested_items"],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{"reply":"","suggested_items":[]}');
    return res.json({
      reply: String(parsed.reply || "").trim(),
      action_title: String(parsed.action_title || "").trim(),
      suggested_items: Array.isArray(parsed.suggested_items) ? parsed.suggested_items : [],
    });
  } catch (err) {
    return handleGeminiError(err, res);
  }
});

app.use("/api/ai", aiRouter);

// Standard JSON limit for non-AI routes
app.use(express.json({ limit: "1mb" }));

// ---- Auth Routes (Original FastAPI Contract) ----
app.post("/auth/register", async (req, res) => {
  const { name, email, phone, password, role } = req.body || {};
  if (!isNonEmptyString(name) || !isValidEmail(email) || !isNonEmptyString(phone) || !isNonEmptyString(password)) {
    return res.status(400).json({ detail: "Name, valid email, phone, and password are required" });
  }
  if (!VALID_ROLES.has(role)) {
    return res.status(400).json({ detail: "Invalid user role" });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPhone = phone.trim();

  for (const existing of users.values()) {
    if (existing.email === normalizedEmail || existing.phone === normalizedPhone) {
      return res.status(400).json({ detail: "Email or phone already registered" });
    }
  }

  const password_hash = await bcrypt.hash(password, 10);
  const newUser = {
    id: nextUserId++,
    name: name.trim(),
    email: normalizedEmail,
    phone: normalizedPhone,
    password_hash,
    role,
    is_active: true,
    created_at: new Date().toISOString(),
  };
  users.set(newUser.id, newUser);
  return res.status(201).json(sanitizeUser(newUser));
});

app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!isValidEmail(email) || typeof password !== "string" || password.length === 0) {
    return res.status(401).json({ detail: "Invalid email or password" });
  }

  const normalizedEmail = email.trim().toLowerCase();
  let matchedUser = null;
  for (const user of users.values()) {
    if (user.email === normalizedEmail) {
      matchedUser = user;
      break;
    }
  }

  if (!matchedUser || !(await bcrypt.compare(password, matchedUser.password_hash))) {
    return res.status(401).json({ detail: "Invalid email or password" });
  }

  const access_token = createAccessToken(matchedUser.id, matchedUser.role);
  return res.json({
    access_token,
    token_type: "bearer",
    user: sanitizeUser(matchedUser),
  });
});

app.get("/auth/me", requireAuth, (req, res) => {
  return res.json(sanitizeUser(req.currentUser));
});

// ---- Wholesale Marketplace Routes ----
const wholesale = express.Router();
wholesale.use(requireAuth);

wholesale.post("/profile", (req, res) => {
  if (!requireRole(req.currentUser, "wholesaler", res)) return;
  const { shop_name, city, address = "", pincode = "" } = req.body || {};
  if (!isNonEmptyString(shop_name) || !isNonEmptyString(city)) {
    return res.status(400).json({ detail: "Shop name and city are required" });
  }
  const existing = wholesalerProfiles.get(req.currentUser.id);
  const profile = {
    id: existing ? existing.id : nextProfileId++,
    user_id: req.currentUser.id,
    shop_name: shop_name.trim(),
    city: city.trim(),
    address: typeof address === "string" ? address.trim() : "",
    pincode: typeof pincode === "string" ? pincode.trim() : "",
  };
  wholesalerProfiles.set(req.currentUser.id, profile);
  return res.json(profile);
});

wholesale.get("/wholesalers", (req, res) => {
  const city = typeof req.query.city === "string" ? req.query.city.trim().toLowerCase() : "";
  const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
  const results = [];
  for (const profile of wholesalerProfiles.values()) {
    if (city && !profile.city.toLowerCase().includes(city)) continue;
    if (q && !profile.shop_name.toLowerCase().includes(q)) continue;
    results.push(profile);
  }
  return res.json(results);
});

wholesale.post("/products", (req, res) => {
  if (!requireRole(req.currentUser, "wholesaler", res)) return;
  const { name, unit, category = "General", stock_qty = 0, reorder_level = 10, expiry_date = null } = req.body || {};
  if (!isNonEmptyString(name) || !isNonEmptyString(unit)) {
    return res.status(400).json({ detail: "Product name and unit are required" });
  }
  const product = {
    id: nextProductId++,
    wholesaler_id: req.currentUser.id,
    name: name.trim(),
    unit: unit.trim(),
    category: isNonEmptyString(category) ? category.trim() : "General",
    stock_qty: Math.max(0, toFiniteNumber(stock_qty, 0)),
    reorder_level: Math.max(0, toFiniteNumber(reorder_level, 10)),
    expiry_date: isNonEmptyString(expiry_date) ? expiry_date.trim() : null,
    is_active: true,
  };
  products.set(product.id, product);
  return res.status(201).json(product);
});

wholesale.get("/products/mine", (req, res) => {
  if (!requireRole(req.currentUser, "wholesaler", res)) return;
  return res.json([...products.values()].filter((p) => p.wholesaler_id === req.currentUser.id));
});

wholesale.patch("/products/:productId", (req, res) => {
  if (!requireRole(req.currentUser, "wholesaler", res)) return;
  const productId = parsePositiveInt(req.params.productId);
  const product = productId ? products.get(productId) : null;
  if (!product || product.wholesaler_id !== req.currentUser.id) {
    return res.status(404).json({ detail: "Product not found" });
  }
  const body = req.body || {};
  if (isNonEmptyString(body.name)) product.name = body.name.trim();
  if (isNonEmptyString(body.unit)) product.unit = body.unit.trim();
  if (typeof body.category === "string") product.category = body.category.trim() || "General";
  if (body.stock_qty !== undefined) product.stock_qty = Math.max(0, toFiniteNumber(body.stock_qty, product.stock_qty));
  if (body.reorder_level !== undefined) product.reorder_level = Math.max(0, toFiniteNumber(body.reorder_level, product.reorder_level));
  if (body.expiry_date !== undefined) product.expiry_date = isNonEmptyString(body.expiry_date) ? body.expiry_date.trim() : null;
  if (typeof body.is_active === "boolean") product.is_active = body.is_active;
  return res.json(product);
});

wholesale.get("/wholesalers/:wholesalerId/products", (req, res) => {
  const wholesalerId = parsePositiveInt(req.params.wholesalerId);
  if (!wholesalerId) return res.json([]);
  return res.json([...products.values()].filter((p) => p.wholesaler_id === wholesalerId && p.is_active));
});

wholesale.post("/orders", (req, res) => {
  if (!requireRole(req.currentUser, "retailer", res)) return;
  const { wholesaler_id, items } = req.body || {};
  const parsedWholesalerId = parsePositiveInt(wholesaler_id);
  if (!parsedWholesalerId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ detail: "Valid wholesaler_id and at least one item are required" });
  }
  const orderId = nextOrderId++;
  const orderItems = items.map((item) => ({
    id: nextOrderItemId++,
    product_id: item.product_id ? parsePositiveInt(item.product_id) : null,
    product_name: String(item.product_name || "").trim(),
    requested_qty: Math.max(0.1, toFiniteNumber(item.requested_qty, 1)),
    unit: String(item.unit || "kg").trim(),
    final_unit_price: null,
  }));
  const order = {
    id: orderId,
    retailer_id: req.currentUser.id,
    wholesaler_id: parsedWholesalerId,
    status: "placed",
    created_at: new Date().toISOString(),
    items: orderItems,
  };
  orders.set(order.id, order);
  return res.status(201).json(order);
});

wholesale.get("/orders", (req, res) => {
  const role = req.currentUser.role;
  if (role !== "retailer" && role !== "wholesaler") {
    return res.status(403).json({ detail: "Only retailers and wholesalers have wholesale orders" });
  }
  const filtered = [...orders.values()].filter((o) =>
    role === "retailer" ? o.retailer_id === req.currentUser.id : o.wholesaler_id === req.currentUser.id
  );
  filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return res.json(filtered);
});

wholesale.patch("/orders/:orderId/status", (req, res) => {
  if (!requireRole(req.currentUser, "wholesaler", res)) return;
  const orderId = parsePositiveInt(req.params.orderId);
  const { status } = req.body || {};
  if (!VALID_ORDER_STATUSES.has(status)) {
    return res.status(400).json({ detail: "Invalid order status" });
  }
  const order = orderId ? orders.get(orderId) : null;
  if (!order || order.wholesaler_id !== req.currentUser.id) {
    return res.status(404).json({ detail: "Order not found" });
  }
  order.status = status;
  const readableStatus = status.replaceAll("_", " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
  const notification = {
    id: nextNotificationId++,
    user_id: order.retailer_id,
    title: `Order #${order.id} Update`,
    message: `Your order #${order.id} is now ${readableStatus}.`,
    is_read: false,
    created_at: new Date().toISOString(),
  };
  notifications.set(notification.id, notification);
  return res.json(order);
});

wholesale.get("/notifications", (req, res) => {
  const mine = [...notifications.values()]
    .filter((n) => n.user_id === req.currentUser.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  return res.json(mine);
});

wholesale.patch("/notifications/:notificationId/read", (req, res) => {
  const notificationId = parsePositiveInt(req.params.notificationId);
  const notif = notificationId ? notifications.get(notificationId) : null;
  if (!notif || notif.user_id !== req.currentUser.id) {
    return res.status(404).json({ detail: "Notification not found" });
  }
  notif.is_read = true;
  return res.json(notif);
});

wholesale.post("/orders/:orderId/invoice", (_req, res) => {
  return res.status(501).json({ detail: "Use internal wholesaler billing records" });
});
wholesale.get("/orders/:orderId/invoice", (_req, res) => {
  return res.status(501).json({ detail: "Use internal wholesaler billing records" });
});

app.use("/wholesale", wholesale);

// Return JSON 404 for unknown API paths
app.use(["/auth", "/wholesale", "/api"], (_req, res) => {
  res.status(404).json({ detail: "Endpoint not found" });
});

// JSON parse error handler
app.use((err, _req, res, next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ detail: "Invalid JSON payload" });
  }
  next(err);
});

async function startServer() {
  const distDir = path.resolve(__dirname, "dist");
  const isProduction = process.env.NODE_ENV === "production";

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      configFile: path.resolve(__dirname, "backend/frontend/vite.config.js"),
      server: {
        middlewareMode: true,
        allowedHosts: true,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(path.join(distDir, "index.html"))) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method === "GET") {
        return res.sendFile(path.join(distDir, "index.html"));
      }
      next();
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`SmartOrder server running at http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start SmartOrder server:", err);
  process.exit(1);
});
