import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  AI_ENDPOINTS,
  ARCHITECTURE_FLOW,
  AUTOMATION_WORKFLOWS,
  BUDDY_FLOW,
  BUSINESS_RULES,
  DATABASE_TABLES,
  DOC_META,
  FOLDER_STRUCTURE,
  I18N_LANGUAGES,
  LOCAL_STORAGE_KEYS,
  ORDERING_AGENT_FLOW,
  PRODUCTION_ROADMAP,
  ROLES_DATA,
  STATUS_LEGEND,
  TECH_STACK,
} from "../data/projectDocsData.js";

const COLORS = {
  indigo: [79, 70, 229],
  slate900: [15, 23, 42],
  slate700: [51, 65, 85],
  slate500: [100, 116, 139],
  slate200: [226, 232, 240],
  slate50: [248, 250, 252],
  emerald: [5, 150, 105],
  white: [255, 255, 255],
};

function sanitizeForPdf(str) {
  // jsPDF built-in Helvetica/Courier supports Latin/ASCII cleanly; strip non-Latin script parentheticals
  return String(str || "")
    .replace(/\s*\([^)]*[^\x00-\x7F][^)]*\)/g, "")
    .replaceAll("₹", "INR ")
    .replaceAll("→", "->")
    .replaceAll("≤", "<=")
    .replaceAll("≥", ">=")
    .replaceAll("—", "-")
    .replaceAll("–", "-")
    .replaceAll("·", "|")
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, "")
    .trim();
}

export function generateDocumentationPdf() {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  let cursorY = 20;

  const ensureSpace = (needed = 24) => {
    if (cursorY + needed > pageHeight - 18) {
      doc.addPage();
      cursorY = 20;
    }
  };

  const addSectionHeading = (num, title, subtitle) => {
    ensureSpace(22);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.indigo);
    doc.text(`SECTION ${num}`, marginX, cursorY);
    cursorY += 4.8;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13.5);
    doc.setTextColor(...COLORS.slate900);
    doc.text(sanitizeForPdf(title), marginX, cursorY);
    cursorY += 2.5;

    doc.setDrawColor(...COLORS.indigo);
    doc.setLineWidth(0.5);
    doc.line(marginX, cursorY, marginX + 26, cursorY);
    cursorY += 4.5;

    if (subtitle) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(...COLORS.slate500);
      const lines = doc.splitTextToSize(sanitizeForPdf(subtitle), contentWidth);
      doc.text(lines, marginX, cursorY);
      cursorY += lines.length * 4 + 2;
    }
  };

  const addSubHeading = (text) => {
    ensureSpace(12);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.slate900);
    doc.text(sanitizeForPdf(text), marginX, cursorY);
    cursorY += 4.5;
  };

  const addParagraph = (text, fontSize = 8.5, color = COLORS.slate700) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(sanitizeForPdf(text), contentWidth);
    ensureSpace(lines.length * 3.8 + 4);
    doc.text(lines, marginX, cursorY);
    cursorY += lines.length * 3.8 + 3;
  };

  const addFlowBox = (title, rawText, fontSize = 6.8) => {
    const cleanLines = sanitizeForPdf(rawText).split("\n");
    const lineHeight = fontSize * 0.48 + 0.6;
    const boxHeight = cleanLines.length * lineHeight + 11;
    ensureSpace(Math.min(boxHeight, 90));

    // If extremely tall, split softly without clipping
    if (cursorY + boxHeight > pageHeight - 18) {
      doc.addPage();
      cursorY = 20;
    }

    doc.setFillColor(...COLORS.slate50);
    doc.setDrawColor(...COLORS.slate200);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, cursorY, contentWidth, boxHeight, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.indigo);
    doc.text(sanitizeForPdf(title).toUpperCase(), marginX + 4, cursorY + 5);

    doc.setFont("courier", "normal");
    doc.setFontSize(fontSize);
    doc.setTextColor(...COLORS.slate900);
    let y = cursorY + 9.5;
    for (const line of cleanLines) {
      if (y > pageHeight - 20) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, marginX + 4, y);
      y += lineHeight;
    }
    cursorY = y + 5;
  };

  // ---------------- COVER PAGE ----------------
  doc.setFillColor(...COLORS.slate900);
  doc.rect(0, 0, pageWidth, 118, "F");
  doc.setFillColor(...COLORS.indigo);
  doc.rect(0, 118, pageWidth, 3, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(165, 180, 252);
  doc.text("TECHNICAL ARCHITECTURE & IMPLEMENTATION REPORT", marginX, 28);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(34);
  doc.setTextColor(...COLORS.white);
  doc.text(DOC_META.title, marginX, 46);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.setTextColor(226, 232, 240);
  const subLines = doc.splitTextToSize(DOC_META.subtitle, contentWidth - 10);
  doc.text(subLines, marginX, 58);

  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Repository: ${DOC_META.repository}   |   Version: ${DOC_META.version}   |   Date: ${DOC_META.generatedDate}`,
    marginX,
    98
  );

  // Runtime Reality Callout
  cursorY = 132;
  doc.setFillColor(238, 242, 255);
  doc.setDrawColor(199, 210, 254);
  doc.roundedRect(marginX, cursorY, contentWidth, 24, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.indigo);
  doc.text("RUNTIME & IMPLEMENTATION HONESTY NOTE", marginX + 4, cursorY + 6.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.slate700);
  const noteLines = doc.splitTextToSize(sanitizeForPdf(DOC_META.runtimeNote), contentWidth - 8);
  doc.text(noteLines, marginX + 4, cursorY + 12);
  cursorY += 32;

  // Legend Table on Cover
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [["Status Tag", "What It Means In This Repository"]],
    body: STATUS_LEGEND.map((s) => [s.label, sanitizeForPdf(s.description)]),
    styles: { fontSize: 8, cellPadding: 3, textColor: COLORS.slate700, lineColor: COLORS.slate200 },
    headStyles: { fillColor: COLORS.slate900, textColor: COLORS.white, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 46, fontStyle: "bold", textColor: COLORS.slate900 } },
  });
  cursorY = doc.lastAutoTable.finalY + 8;

  // Table of Contents
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.slate900);
  doc.text("CONTENTS", marginX, cursorY);
  cursorY += 4.5;

  const toc = [
    ["01", "Project Overview & Core Objectives"],
    ["02", "Technology Stack Used (Frontend, Backend, Database & AI)"],
    ["03", "System Architecture & Database Schema"],
    ["04", "Where & How We Built the LLM / AI Features"],
    ["05", "Voice-First AI Retailer Assistant (SmartOrder Buddy)"],
    ["06", "n8n-Style Event-Driven Automation Workflows"],
    ["07", "Multi-Language Support (i18n)"],
    ["08", "Key Files & Folder Structure Guide"],
    ["09", "Future Production Roadmap"],
  ];

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    body: toc.map(([n, t]) => [n, t]),
    theme: "plain",
    styles: { fontSize: 8.5, cellPadding: 2, textColor: COLORS.slate700 },
    columnStyles: {
      0: { cellWidth: 12, fontStyle: "bold", textColor: COLORS.indigo },
      1: { fontStyle: "bold" },
    },
  });

  // ---------------- SECTION 1 ----------------
  doc.addPage();
  cursorY = 20;
  addSectionHeading(
    "01",
    "Project Overview & Core Objectives",
    "What SmartOrder solves, the 4 isolated user roles, and the strict business rules enforced across UI and server routes."
  );
  addParagraph(
    "SmartOrder is an AI-Powered Intelligent Wholesale Marketplace and Business Automation Platform built for Indian hyperlocal grocery trade (seeded with realistic Coimbatore wholesale shops, kirana retailers, and homemade snack sellers). It connects local retailers with wholesalers using structured list ordering, voice/photo AI extraction, inventory & expiry intelligence, a separate Blinkit-style Homemade Marketplace, and an AI Entrepreneur Advisor."
  );

  addSubHeading("All 4 User Roles & Capabilities");
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [["Role", "Core Capabilities", "Seed Demo Account", "Status"]],
    body: ROLES_DATA.map((r) => [
      r.role,
      sanitizeForPdf(r.capabilities),
      sanitizeForPdf(r.sampleAccount),
      r.status,
    ]),
    styles: { fontSize: 7.5, cellPadding: 2.6, textColor: COLORS.slate700, valign: "top" },
    headStyles: { fillColor: COLORS.indigo, textColor: COLORS.white, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 28, fontStyle: "bold" }, 2: { cellWidth: 34 }, 3: { cellWidth: 24 } },
  });
  cursorY = doc.lastAutoTable.finalY + 7;

  addSubHeading("Strict Business Rules (Never Violated)");
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [["Business Rule", "Policy", "How Enforced in Code"]],
    body: BUSINESS_RULES.map((b) => [
      sanitizeForPdf(b.rule),
      sanitizeForPdf(b.detail),
      sanitizeForPdf(b.enforcement),
    ]),
    styles: { fontSize: 7.5, cellPadding: 2.6, textColor: COLORS.slate700, valign: "top" },
    headStyles: { fillColor: COLORS.slate900, textColor: COLORS.white, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 36, fontStyle: "bold" }, 2: { cellWidth: 54 } },
  });
  cursorY = doc.lastAutoTable.finalY + 6;

  // ---------------- SECTION 2 ----------------
  doc.addPage();
  cursorY = 20;
  addSectionHeading(
    "02",
    "Technology Stack Used",
    "Exact libraries, runtimes, and tools verified in package.json, server.js, docker-compose.yml, and backend/frontend/."
  );
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [["Layer", "Technology / Library", "Exact Purpose", "Mode"]],
    body: TECH_STACK.map((t) => [t.layer, sanitizeForPdf(t.tech), sanitizeForPdf(t.purpose), t.mode]),
    styles: { fontSize: 7.4, cellPadding: 2.4, textColor: COLORS.slate700, valign: "top" },
    headStyles: { fillColor: COLORS.slate900, textColor: COLORS.white, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 24, fontStyle: "bold" }, 1: { cellWidth: 44 }, 3: { cellWidth: 24 } },
  });
  cursorY = doc.lastAutoTable.finalY + 6;

  addParagraph(
    "Important Inspection Finding: The original GitHub repository (PR3325/SMART_ORDER_APP) included a Python FastAPI + SQLAlchemy backend under backend/app/. When adapted for the AI Studio Node.js preview environment, backend/app/ was cleared (currently an empty directory) and replaced by server.js (Express 5 + Vite middleware + Gemini proxy + in-memory JWT/bcrypt mirror). docker-compose.yml (PostgreSQL 16) remains intact as the target database blueprint."
  );

  // ---------------- SECTION 3 ----------------
  doc.addPage();
  cursorY = 20;
  addSectionHeading(
    "03",
    "System Architecture & Database Schema",
    "High-level request routing across Live Server, External FastAPI Target, and localStorage Demo Fallback."
  );
  addFlowBox("System Architecture & Dual-Mode Data Flow", ARCHITECTURE_FLOW, 6.7);

  addSubHeading("Key Tables / Collections");
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [["Table / Store", "Key Columns / Fields", "Purpose & Isolation Notes", "Active Backing"]],
    body: DATABASE_TABLES.map((d) => [
      d.table,
      sanitizeForPdf(d.columns),
      sanitizeForPdf(d.notes),
      d.status,
    ]),
    styles: { fontSize: 7, cellPadding: 2.2, textColor: COLORS.slate700, valign: "top" },
    headStyles: { fillColor: COLORS.indigo, textColor: COLORS.white, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 34, fontStyle: "bold" }, 3: { cellWidth: 27 } },
  });
  cursorY = doc.lastAutoTable.finalY + 6;

  addSubHeading("Browser localStorage Keys");
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [["localStorage Key", "Purpose"]],
    body: LOCAL_STORAGE_KEYS.map((k) => [k.key, sanitizeForPdf(k.purpose)]),
    styles: { fontSize: 7.2, cellPadding: 2.1, textColor: COLORS.slate700 },
    headStyles: { fillColor: COLORS.slate900, textColor: COLORS.white, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 52, font: "courier", fontStyle: "bold" } },
  });

  // ---------------- SECTION 4 ----------------
  doc.addPage();
  cursorY = 20;
  addSectionHeading(
    "04",
    "Where & How We Built the LLM / AI Features",
    "All AI calls run strictly server-side through Express /api/ai/* proxy routes using @google/genai (model: gemini-helium)."
  );
  addParagraph(
    "Security & Honesty Design: No Gemini API key is ever exposed in browser bundles, and there is no API key entry UI. server.js reads process.env.GEMINI_API_KEY and initializes GoogleGenAI. Every call sets store: false and generation_config: { thinking_level: 'low' }. When GEMINI_API_KEY is unset, endpoints return HTTP 503 (GEMINI_MISSING_KEY) instead of faking responses."
  );

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [["Endpoint", "Client Helper / UI", "Model", "Prompt & Output Behavior"]],
    body: AI_ENDPOINTS.map((a) => [
      a.endpoint,
      sanitizeForPdf(`${a.clientFn}\n${a.uiFile}`),
      sanitizeForPdf(a.model),
      sanitizeForPdf(a.description),
    ]),
    styles: { fontSize: 7.1, cellPadding: 2.3, textColor: COLORS.slate700, valign: "top" },
    headStyles: { fillColor: COLORS.slate900, textColor: COLORS.white, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 34, fontStyle: "bold" }, 1: { cellWidth: 32 }, 2: { cellWidth: 28 } },
  });
  cursorY = doc.lastAutoTable.finalY + 6;

  addFlowBox("Phase 3 AI Smart Order Agent — Step-by-Step Pipeline", ORDERING_AGENT_FLOW, 6.7);

  // ---------------- SECTION 5 ----------------
  doc.addPage();
  cursorY = 20;
  addSectionHeading(
    "05",
    "Voice-First AI Retailer Assistant (SmartOrder Buddy)",
    "Warm, regional-language voice companion mounted globally across every tab of the Retailer Dashboard."
  );
  addFlowBox("SmartOrder Buddy End-to-End Flow", BUDDY_FLOW, 6.8);

  addSubHeading("Privacy, Safety & UX Guardrails");
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [["Guardrail", "Implementation Detail"]],
    body: [
      [
        "Strict Context Sanitization",
        "SmartOrderBuddy.jsx and server.js (/api/ai/retailer-buddy) both strip payloads down to shop_name, city, preferred_wholesalers, own my_orders (max 10), own unread_notifications (max 6-8), and own recent_items (max 12-15). Zero other users' records or prices are included.",
      ],
      [
        "No Price Negotiation Rule",
        "System instruction explicitly forbids quoting, negotiating, or approving wholesale rates, politely reminding the shopkeeper that SmartOrder sends lists directly to wholesalers to pack and notify.",
      ],
      [
        "Human-in-the-Loop Action Cards",
        "When asked to build a list or reorder, Gemini returns suggested_items JSON. Items with missing/unclear quantities are flagged needs_review (amber). Nothing enters the order until the retailer reviews and taps 'Send to Grocery List'.",
      ],
      [
        "Mobile-First & Cart Safe",
        "Large >= 44-56px tap targets, animated listening feedback, persistent Read Aloud toggle (smartorder_buddy_tts), and liftForCartBar={activeTab === 'homemade'} so the floating button never overlaps the Homemade Store checkout bar.",
      ],
      [
        "Friendly Companion Mode",
        "Short natural responses (2-4 sentences) optimized for speechSynthesis, avoiding markdown symbols while handling greetings, daily shop tips, and casual slow-hour chats.",
      ],
    ],
    styles: { fontSize: 7.7, cellPadding: 2.8, textColor: COLORS.slate700, valign: "top" },
    headStyles: { fillColor: COLORS.indigo, textColor: COLORS.white, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 44, fontStyle: "bold" } },
  });

  // ---------------- SECTION 6 ----------------
  cursorY = doc.lastAutoTable.finalY + 10;
  ensureSpace(65);
  addSectionHeading(
    "06",
    "n8n-Style Event-Driven Automation Workflows",
    "Comparison of current in-app event execution vs. planned production n8n webhook mapping."
  );
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [["Rule ID / Trigger", "Current In-App Handling", "Mode", "Production n8n Webhook Mapping"]],
    body: AUTOMATION_WORKFLOWS.map((w) => [
      `${w.id}\n(${sanitizeForPdf(w.trigger)})`,
      sanitizeForPdf(w.inAppAction),
      w.currentMode,
      sanitizeForPdf(w.n8nMapping),
    ]),
    styles: { fontSize: 7.1, cellPadding: 2.4, textColor: COLORS.slate700, valign: "top" },
    headStyles: { fillColor: COLORS.slate900, textColor: COLORS.white, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 42, fontStyle: "bold" }, 2: { cellWidth: 26 } },
  });
  cursorY = doc.lastAutoTable.finalY + 5;
  addParagraph(
    "Users with Wholesaler or Seller roles can toggle any rule on/off inside AutomationCenterPanel.jsx. Events are logged with status 'executed' when enabled or 'skipped_disabled' when paused, isolated per owner_scope (user:<id>)."
  );

  // ---------------- SECTION 7 ----------------
  doc.addPage();
  cursorY = 20;
  addSectionHeading(
    "07",
    "Multi-Language Support (i18n)",
    "Dynamic 6-language UI translation synchronized across browser voice APIs and Gemini system instructions."
  );
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [["BCP-47 Code", "Language", "Synchronized Targets"]],
    body: I18N_LANGUAGES.map((l) => [l.code, l.language, l.syncTargets]),
    styles: { fontSize: 8, cellPadding: 2.6, textColor: COLORS.slate700 },
    headStyles: { fillColor: COLORS.indigo, textColor: COLORS.white, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 28, font: "courier", fontStyle: "bold" }, 1: { cellWidth: 32, fontStyle: "bold" } },
  });
  cursorY = doc.lastAutoTable.finalY + 6;
  addParagraph(
    "How it works: LanguageProvider in backend/frontend/src/i18n.jsx holds the TRANSLATIONS dictionary, persists the user's choice in localStorage key 'smartorder_lang', updates document.documentElement.lang, and exposes t(key), translateStatus(status), speakText(text, langCode), and stopSpeaking(). Both AiSmartOrderPanel.jsx and SmartOrderBuddy.jsx pass lang directly to window.SpeechRecognition and Gemini backend requests. On server.js, resolveLanguageName(code) instructs Gemini to reply in the chosen language (while keeping product_name in clean English for deterministic catalogue matching)."
  );

  // ---------------- SECTION 8 ----------------
  addSectionHeading(
    "08",
    "Key Files & Folder Structure Guide",
    "Verified directory map of the active repository so features can be explained and maintained easily."
  );
  addFlowBox("Verified Repository File Tree", FOLDER_STRUCTURE, 6.0);

  // ---------------- SECTION 9 ----------------
  doc.addPage();
  cursorY = 20;
  addSectionHeading(
    "09",
    "Future Production Roadmap",
    "Actionable checklist for migrating SmartOrder from preview/demo persistence to full production infrastructure."
  );
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [["Area", "Current State", "Production Target", "Priority"]],
    body: PRODUCTION_ROADMAP.map((p) => [
      sanitizeForPdf(p.area),
      sanitizeForPdf(p.current),
      sanitizeForPdf(p.target),
      p.priority,
    ]),
    styles: { fontSize: 7.6, cellPadding: 2.8, textColor: COLORS.slate700, valign: "top" },
    headStyles: { fillColor: COLORS.slate900, textColor: COLORS.white, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 34, fontStyle: "bold" }, 1: { cellWidth: 44 }, 3: { cellWidth: 18, fontStyle: "bold" } },
  });

  // Running Headers & Footers on all pages except Cover Page
  const totalPages = doc.getNumberOfPages();
  for (let i = 2; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...COLORS.slate200);
    doc.setLineWidth(0.25);
    doc.line(marginX, 12, pageWidth - marginX, 12);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slate500);
    doc.text("SmartOrder - Project Documentation Report", marginX, 9.5);
    doc.setFont("helvetica", "normal");
    doc.text(DOC_META.repository, pageWidth - marginX, 9.5, { align: "right" });

    doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slate500);
    doc.text("Live Implementation + Demo Fallback Audit | Generated from Repository", marginX, pageHeight - 7.5);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - marginX, pageHeight - 7.5, { align: "right" });
  }

  doc.save("SmartOrder_Project_Documentation.pdf");
}
