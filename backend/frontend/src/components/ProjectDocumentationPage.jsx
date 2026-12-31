import { useState } from "react";
import { ArrowLeft, Download, FileText, Loader2, Printer } from "lucide-react";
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
} from "../data/projectDocsData";
import { generateDocumentationPdf } from "../utils/generateDocumentationPdf";

function StatusBadge({ label }) {
  const lower = String(label || "").toLowerCase();
  let cls = "border-slate-200 bg-slate-100 text-slate-700";
  if (lower.includes("live") && !lower.includes("demo") && !lower.includes("target")) {
    cls = "border-emerald-200 bg-emerald-50 text-emerald-800";
  } else if (lower.includes("demo") || lower.includes("in-app")) {
    cls = "border-amber-200 bg-amber-50 text-amber-800";
  } else if (lower.includes("target")) {
    cls = "border-indigo-200 bg-indigo-50 text-indigo-800";
  } else if (lower === "high") {
    cls = "border-red-200 bg-red-50 text-red-700";
  } else if (lower === "medium") {
    cls = "border-amber-200 bg-amber-50 text-amber-800";
  }
  return (
    <span className={`inline-block whitespace-nowrap rounded border px-2 py-0.5 text-[10px] font-semibold ${cls}`}>
      {label}
    </span>
  );
}

function SectionHeader({ number, title, subtitle }) {
  return (
    <div className="mb-4 border-b border-slate-200 pb-3">
      <p className="font-mono text-[11px] font-semibold tracking-wider text-indigo-600 uppercase">
        Section {number}
      </p>
      <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">{title}</h2>
      {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
    </div>
  );
}

function FlowBlock({ title, content }) {
  return (
    <div className="doc-avoid-break rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="mb-2 text-[10px] font-bold tracking-wider text-indigo-600 uppercase">
        {title}
      </p>
      <pre className="overflow-x-auto whitespace-pre font-mono text-[11px] leading-relaxed text-slate-800">
        {content}
      </pre>
    </div>
  );
}

export default function ProjectDocumentationPage({ onBack, onToast }) {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      // Allow UI spinner frame to paint before synchronous jsPDF work
      await new Promise((r) => setTimeout(r, 40));
      generateDocumentationPdf();
      onToast?.("Downloaded SmartOrder_Project_Documentation.pdf", "success");
    } catch (err) {
      onToast?.(`PDF export failed: ${err.message}`, "error");
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    try {
      window.print();
    } catch {
      onToast?.("Use Download PDF to save directly from this preview window.", "info");
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 print:bg-white">
      {/* Sticky Non-Printing Toolbar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to App
            </button>
            <div className="hidden items-center gap-2 sm:flex">
              <FileText className="h-4 w-4 text-indigo-600" />
              <span className="text-sm font-semibold text-slate-900">
                Project Documentation Report
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {downloading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {downloading ? "Generating PDF..." : "Download PDF"}
            </button>
          </div>
        </div>
      </header>

      {/* Printable Document Sheets */}
      <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8 print:max-w-none print:space-y-0 print:p-0">
        {/* COVER TITLE PAGE */}
        <article className="doc-sheet doc-page-break overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm print:rounded-none print:border-0 print:shadow-none">
          <div className="bg-slate-900 px-8 py-14 text-white sm:px-12">
            <p className="font-mono text-xs font-semibold tracking-widest text-indigo-300 uppercase">
              {DOC_META.docType}
            </p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
              {DOC_META.title}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-300">
              {DOC_META.subtitle}
            </p>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/15 pt-5 text-xs text-slate-300">
              <span>Repository: <strong className="text-white">{DOC_META.repository}</strong></span>
              <span>Version: <strong className="text-white">{DOC_META.version}</strong></span>
              <span>Generated: <strong className="text-white">{DOC_META.generatedDate}</strong></span>
            </div>
          </div>
          <div className="h-1.5 bg-indigo-600" />

          <div className="space-y-6 p-8 sm:p-12">
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
              <p className="text-[11px] font-bold tracking-wider text-indigo-700 uppercase">
                Implementation Status & Honesty Note
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {DOC_META.runtimeNote}
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {STATUS_LEGEND.map((item) => (
                <div key={item.key} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <StatusBadge label={item.label} />
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.description}</p>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <h3 className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
                Table of Contents
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  ["01", "Project Overview & Core Objectives"],
                  ["02", "Technology Stack Used"],
                  ["03", "System Architecture & Database Schema"],
                  ["04", "Where & How We Built the LLM / AI Features"],
                  ["05", "Voice-First AI Assistant (SmartOrder Buddy)"],
                  ["06", "n8n-Style Event-Driven Automations"],
                  ["07", "Multi-Language Support (i18n)"],
                  ["08", "Key Files & Folder Structure Guide"],
                  ["09", "Future Production Roadmap"],
                ].map(([num, label]) => (
                  <div
                    key={num}
                    className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span className="font-mono font-bold text-indigo-600">{num}</span>
                    <span className="font-medium text-slate-800">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </article>

        {/* SECTION 1 */}
        <article className="doc-sheet doc-page-break rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:border-0 print:shadow-none">
          <SectionHeader
            number="01"
            title="Project Overview & Core Objectives"
            subtitle="What SmartOrder is, what all 4 user roles can do, and the strict business rules enforced across the app."
          />
          <p className="mb-5 text-xs leading-relaxed text-slate-700">
            <strong>SmartOrder</strong> is an AI-Powered Intelligent Wholesale Marketplace and Business Automation Platform tailored for Indian hyperlocal grocery trade. Pre-populated with realistic Coimbatore wholesalers, kirana retailers, and homemade snack sellers, it combines structured quantity-only wholesale ordering, multimodal Gemini AI extraction, inventory/expiry BI analytics, a completely separate Blinkit-style Homemade Marketplace, and an AI Entrepreneur Advisor.
          </p>

          <h3 className="mb-2.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
            All 4 User Roles
          </h3>
          <div className="mb-6 overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Role</th>
                  <th className="px-4 py-2.5 font-semibold">What This Role Can Do</th>
                  <th className="px-4 py-2.5 font-semibold">Demo Account</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ROLES_DATA.map((r) => (
                  <tr key={r.key} className="align-top">
                    <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">{r.role}</td>
                    <td className="px-4 py-3 text-slate-600 leading-relaxed">{r.capabilities}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{r.sampleAccount}</td>
                    <td className="px-4 py-3"><StatusBadge label={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mb-2.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
            Strict Business Rules
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {BUSINESS_RULES.map((rule) => (
              <div key={rule.rule} className="doc-avoid-break rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <h4 className="text-xs font-bold text-slate-900">{rule.rule}</h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{rule.detail}</p>
                <p className="mt-2 border-t border-slate-200 pt-2 text-[11px] text-indigo-700">
                  <strong>Enforcement:</strong> {rule.enforcement}
                </p>
              </div>
            ))}
          </div>
        </article>

        {/* SECTION 2 */}
        <article className="doc-sheet doc-page-break rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:border-0 print:shadow-none">
          <SectionHeader
            number="02"
            title="Technology Stack Used"
            subtitle="Every verified technology, library, and runtime actually present in this repository."
          />
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Layer</th>
                  <th className="px-4 py-2.5 font-semibold">Technology / Library</th>
                  <th className="px-4 py-2.5 font-semibold">Exact Purpose in SmartOrder</th>
                  <th className="px-4 py-2.5 font-semibold">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {TECH_STACK.map((row) => (
                  <tr key={row.layer + row.tech} className="align-top">
                    <td className="px-4 py-2.5 font-semibold text-slate-900 whitespace-nowrap">{row.layer}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-indigo-700">{row.tech}</td>
                    <td className="px-4 py-2.5 text-slate-600 leading-relaxed">{row.purpose}</td>
                    <td className="px-4 py-2.5"><StatusBadge label={row.mode} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <strong>Honest Repository Audit:</strong> The original imported repo used FastAPI + SQLAlchemy under <code className="font-mono">backend/app/</code>. During migration to the Node.js preview environment, <code className="font-mono">backend/app/</code> was cleared (empty directory on disk) and replaced by <code className="font-mono">server.js</code> (Express 5 + Vite middleware + Gemini proxy). <code className="font-mono">docker-compose.yml</code> (PostgreSQL 16) remains in the repo root as the production database template.
          </div>
        </article>

        {/* SECTION 3 */}
        <article className="doc-sheet doc-page-break rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:border-0 print:shadow-none">
          <SectionHeader
            number="03"
            title="System Architecture & Database Schema"
            subtitle="Data flow from React UI through Express / FastAPI fallback layers and relational schema mapping."
          />
          <FlowBlock title="System Data Flow & Fallback Architecture" content={ARCHITECTURE_FLOW} />

          <h3 className="mt-6 mb-2.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
            Key Database Tables / Collections
          </h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Table / Collection</th>
                  <th className="px-3 py-2.5 font-semibold">Columns / Fields</th>
                  <th className="px-3 py-2.5 font-semibold">Purpose & Isolation</th>
                  <th className="px-3 py-2.5 font-semibold">Backing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DATABASE_TABLES.map((t) => (
                  <tr key={t.table} className="align-top">
                    <td className="px-3 py-2.5 font-mono text-[11px] font-semibold text-slate-900">{t.table}</td>
                    <td className="px-3 py-2.5 font-mono text-[10px] text-slate-600">{t.columns}</td>
                    <td className="px-3 py-2.5 text-slate-600 leading-relaxed">{t.notes}</td>
                    <td className="px-3 py-2.5"><StatusBadge label={t.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mt-6 mb-2.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
            localStorage Keys (Preview / Client State)
          </h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-slate-100">
                {LOCAL_STORAGE_KEYS.map((k) => (
                  <tr key={k.key}>
                    <td className="w-60 px-3 py-2 font-mono text-[11px] font-semibold text-indigo-700">{k.key}</td>
                    <td className="px-3 py-2 text-slate-600">{k.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        {/* SECTION 4 */}
        <article className="doc-sheet doc-page-break rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:border-0 print:shadow-none">
          <SectionHeader
            number="04"
            title="Where & How We Built the LLM / AI Features"
            subtitle="Exact files, endpoints, models, and human-in-the-loop validation powered by the Gemini API."
          />
          <p className="mb-4 text-xs leading-relaxed text-slate-700">
            All AI calls run strictly server-side through Express proxy routes in <code className="font-mono font-semibold">server.js</code> using the official <code className="font-mono">@google/genai</code> SDK (<code className="font-mono">ai.interactions.create()</code> with <code className="font-mono">model: &quot;gemini-helium&quot;</code>, <code className="font-mono">store: false</code>, <code className="font-mono">thinking_level: &quot;low&quot;</code>). No API key is ever sent to the browser, and if <code className="font-mono">GEMINI_API_KEY</code> is unset, routes return a clear HTTP <code className="font-mono">503</code> (<code className="font-mono">GEMINI_MISSING_KEY</code>) instead of mocking AI outputs.
          </p>

          <div className="mb-6 overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Endpoint</th>
                  <th className="px-3 py-2.5 font-semibold">Helper / UI File</th>
                  <th className="px-3 py-2.5 font-semibold">Model Config</th>
                  <th className="px-3 py-2.5 font-semibold">How It Works</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {AI_ENDPOINTS.map((ep) => (
                  <tr key={ep.endpoint} className="align-top">
                    <td className="px-3 py-2.5 font-mono text-[11px] font-semibold text-indigo-700 whitespace-nowrap">{ep.endpoint}</td>
                    <td className="px-3 py-2.5 font-mono text-[10px] text-slate-600">
                      <div>{ep.clientFn}</div>
                      <div className="mt-1 font-semibold text-slate-800">{ep.uiFile}</div>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-slate-600">{ep.model}</td>
                    <td className="px-3 py-2.5 text-slate-600 leading-relaxed">{ep.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <FlowBlock title="AI Smart Order Agent — Step-by-Step Pipeline" content={ORDERING_AGENT_FLOW} />
        </article>

        {/* SECTION 5 */}
        <article className="doc-sheet doc-page-break rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:border-0 print:shadow-none">
          <SectionHeader
            number="05"
            title='Voice-First AI Retailer Assistant ("SmartOrder Buddy")'
            subtitle="Step-by-step multilingual voice workflow, strict privacy scoping, and editable confirmation cards."
          />
          <FlowBlock title="SmartOrder Buddy Interaction Pipeline" content={BUDDY_FLOW} />

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              ["Strict Privacy Scoping", "Only the logged-in retailer's own orders, statuses, preferred wholesalers, unread notifications, and recent items are passed to Gemini. Sanitized twice (client & server.js)."],
              ["No Price Negotiation Rule", "Explicitly instructs Gemini to politely remind retailers asking about wholesale prices/rates that SmartOrder sends lists directly to wholesalers to pack and notify."],
              ["Editable Action Cards", "Reorder or grocery list requests render an editable card inside the chat drawer with amber needs_review highlights and a 'Send to Grocery List' confirmation button."],
              ["Regional Speech & Mobile UX", "Supports all 6 Indian languages for both SpeechRecognition and speechSynthesis with a persistent Read Aloud toggle and cart-bar-safe floating button placement."],
            ].map(([title, desc]) => (
              <div key={title} className="doc-avoid-break rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <h4 className="text-xs font-bold text-slate-900">{title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{desc}</p>
              </div>
            ))}
          </div>
        </article>

        {/* SECTION 6 */}
        <article className="doc-sheet doc-page-break rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:border-0 print:shadow-none">
          <SectionHeader
            number="06"
            title="n8n-Style Event-Driven Automation Workflows"
            subtitle="What currently runs in-app vs. how each trigger maps to production n8n webhooks."
          />
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Rule ID & Trigger</th>
                  <th className="px-3 py-2.5 font-semibold">Current In-App Action</th>
                  <th className="px-3 py-2.5 font-semibold">Mode</th>
                  <th className="px-3 py-2.5 font-semibold">External n8n Webhook Mapping</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {AUTOMATION_WORKFLOWS.map((wf) => (
                  <tr key={wf.id} className="align-top">
                    <td className="px-3 py-3">
                      <p className="font-mono text-[10px] font-semibold text-indigo-700">{wf.id}</p>
                      <p className="mt-1 font-medium text-slate-800">{wf.trigger}</p>
                    </td>
                    <td className="px-3 py-3 text-slate-600 leading-relaxed">{wf.inAppAction}</td>
                    <td className="px-3 py-3"><StatusBadge label={wf.currentMode} /></td>
                    <td className="px-3 py-3 font-mono text-[10px] text-slate-700 leading-relaxed">{wf.n8nMapping}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-slate-600">
            Wholesalers and Sellers can pause/resume rules inside <code className="font-mono">AutomationCenterPanel.jsx</code>. Runs are logged as <code className="font-mono">executed</code> or <code className="font-mono">skipped_disabled</code>, strictly filtered by <code className="font-mono">owner_scope</code>.
          </p>
        </article>

        {/* SECTION 7 */}
        <article className="doc-sheet doc-page-break rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:border-0 print:shadow-none">
          <SectionHeader
            number="07"
            title="Multi-Language Support (i18n)"
            subtitle="Supported Indian languages, localStorage persistence, and full voice + Gemini synchronization."
          />
          <div className="mb-5 overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Language Code</th>
                  <th className="px-4 py-2.5 font-semibold">Language</th>
                  <th className="px-4 py-2.5 font-semibold">Script Label</th>
                  <th className="px-4 py-2.5 font-semibold">Synchronized Systems</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {I18N_LANGUAGES.map((lang) => (
                  <tr key={lang.code}>
                    <td className="px-4 py-2.5 font-mono font-semibold text-indigo-700">{lang.code}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{lang.language}</td>
                    <td className="px-4 py-2.5 text-slate-700">{lang.scriptLabel}</td>
                    <td className="px-4 py-2.5 text-slate-600">{lang.syncTargets}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-relaxed text-slate-700">
            Translations live in <code className="font-mono font-semibold">backend/frontend/src/i18n.jsx</code> via <code className="font-mono">LanguageProvider</code> and <code className="font-mono">TRANSLATIONS</code>. The user&apos;s selection is persisted in <code className="font-mono">localStorage[&quot;smartorder_lang&quot;]</code>, applied to <code className="font-mono">document.documentElement.lang</code>, and automatically forwarded to <code className="font-mono">window.SpeechRecognition</code>, <code className="font-mono">window.speechSynthesis</code> (<code className="font-mono">speakText()</code>), and all Gemini server routes via <code className="font-mono">resolveLanguageName()</code>.
          </p>
        </article>

        {/* SECTION 8 */}
        <article className="doc-sheet doc-page-break rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:border-0 print:shadow-none">
          <SectionHeader
            number="08"
            title="Key Files & Folder Structure Guide"
            subtitle="Complete map of the active repository structure to simplify maintenance and project handoffs."
          />
          <FlowBlock title="Verified Repository Tree" content={FOLDER_STRUCTURE} />
        </article>

        {/* SECTION 9 */}
        <article className="doc-sheet rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:border-0 print:shadow-none">
          <SectionHeader
            number="09"
            title="Future Production Roadmap"
            subtitle="Practical checklist to transition SmartOrder from preview/local setup to production scale."
          />
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Area</th>
                  <th className="px-4 py-2.5 font-semibold">Current State</th>
                  <th className="px-4 py-2.5 font-semibold">Production Target</th>
                  <th className="px-4 py-2.5 font-semibold">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PRODUCTION_ROADMAP.map((item) => (
                  <tr key={item.area} className="align-top">
                    <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">{item.area}</td>
                    <td className="px-4 py-3 text-slate-600 leading-relaxed">{item.current}</td>
                    <td className="px-4 py-3 text-slate-700 leading-relaxed">{item.target}</td>
                    <td className="px-4 py-3"><StatusBadge label={item.priority} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-6 border-t border-slate-100 pt-4 text-center text-[11px] text-slate-400">
            End of Report · {DOC_META.title} ({DOC_META.repository}) · {DOC_META.generatedDate}
          </p>
        </article>
      </main>
    </div>
  );
}
