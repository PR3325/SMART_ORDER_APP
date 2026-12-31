import { useEffect, useState } from "react";
import {
  Bookmark,
  Briefcase,
  Lightbulb,
  Loader2,
  MapPin,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  aiEntrepreneurChat,
  aiGenerateBusinessPlan,
  deleteSavedBusinessPlan,
  getSavedBusinessPlans,
  saveBusinessPlan,
} from "../api";
import { formatRelativeTime } from "../demoStore";
import { useLanguage } from "../i18n";
import { EmptyState } from "./UiPrimitives";

export default function EntrepreneurDashboard({ token, activeTab, onToast }) {
  const { lang } = useLanguage();
  const [form, setForm] = useState({
    location: "Coimbatore",
    budget: "₹50,000",
    interest: "Homemade snacks & tiffin mixes",
    question: "",
  });
  const [generating, setGenerating] = useState(false);
  const [activePlan, setActivePlan] = useState(null);
  const [savedPlans, setSavedPlans] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const loadSaved = async () => {
    try {
      const list = await getSavedBusinessPlans(token);
      setSavedPlans(list);
      if (!activePlan && list.length > 0) {
        setActivePlan(list[0]);
      }
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  useEffect(() => {
    loadSaved();
  }, [token]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const { plan } = await aiGenerateBusinessPlan({ ...form, language: lang });
      setActivePlan({
        id: null,
        location: form.location,
        budget: form.budget,
        interest: form.interest,
        plan,
        created_at: new Date().toISOString(),
      });
      setChatHistory([]);
      onToast?.("Generated tailored business blueprint with Gemini.", "success");
    } catch (err) {
      onToast?.(err.message, "error");
    } finally {
      setGenerating(false);
    }
  };

  const handleSavePlan = async () => {
    if (!activePlan?.plan) return;
    try {
      const saved = await saveBusinessPlan(token, {
        location: activePlan.location,
        budget: activePlan.budget,
        interest: activePlan.interest,
        plan: activePlan.plan,
      });
      setActivePlan(saved);
      await loadSaved();
      onToast?.("Business plan saved to your history.", "success");
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const handleDeletePlan = async (id) => {
    try {
      await deleteSavedBusinessPlan(token, id);
      if (activePlan?.id === id) setActivePlan(null);
      await loadSaved();
      onToast?.("Saved plan removed.", "info");
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  const handleChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatInput("");
    const nextHistory = [...chatHistory, { role: "user", text: userMsg }];
    setChatHistory(nextHistory);
    setChatLoading(true);
    try {
      const { answer } = await aiEntrepreneurChat({
        question: userMsg,
        planContext: activePlan || form,
        history: chatHistory,
        language: lang,
      });
      setChatHistory([...nextHistory, { role: "assistant", text: answer }]);
    } catch (err) {
      onToast?.(err.message, "error");
    } finally {
      setChatLoading(false);
    }
  };

  if (activeTab === "saved") {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Saved Business Plans</h3>
          <p className="text-xs text-slate-500">
            Revisit or compare your saved startup blueprints.
          </p>
        </div>

        {savedPlans.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="No saved plans yet"
            description="Generate a business plan from the AI Advisor tab and click Save Plan."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {savedPlans.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      {entry.plan?.title}
                    </h4>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="h-3 w-3" />
                      {entry.location} · {entry.budget} · {formatRelativeTime(entry.created_at)}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeletePlan(entry.id)}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                  {entry.plan?.summary}
                </p>
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => setActivePlan(entry)}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Preview Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activePlan && (
          <PlanDetailCard planEntry={activePlan} onSave={null} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Guided Generator Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          <h3 className="text-base font-semibold text-slate-900">AI Entrepreneur Assistant</h3>
        </div>
        <form onSubmit={handleGenerate} className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Location / City</label>
            <input
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g., Coimbatore"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Investment Budget</label>
            <input
              required
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: e.target.value })}
              placeholder="e.g., ₹50,000"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Interest Area</label>
            <input
              required
              value={form.interest}
              onChange={(e) => setForm({ ...form, interest: e.target.value })}
              placeholder="e.g., mini grocery store, homemade snacks"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <input
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              placeholder="Optional focus (e.g., target college students or apartment families)"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Lightbulb className="h-3.5 w-3.5" />}
            {generating ? "Generating Plan..." : "Generate Business Blueprint"}
          </button>
        </form>
      </section>

      {activePlan ? (
        <PlanDetailCard
          planEntry={activePlan}
          onSave={activePlan.id ? null : handleSavePlan}
        />
      ) : (
        <EmptyState
          icon={Briefcase}
          title="Build your first business blueprint"
          description="Enter your city, INR budget, and interest area above to generate tailored startup ideas and launch steps."
        />
      )}

      {/* Advisor Chat */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h4 className="text-sm font-semibold text-slate-900">Ask the Advisor</h4>
        <p className="mt-0.5 text-xs text-slate-500">
          Ask follow-up questions about FSSAI licensing, pricing margins, packaging, or local Coimbatore marketing.
        </p>

        <div className="mt-4 max-h-64 space-y-3 overflow-y-auto rounded-lg bg-slate-50 p-3">
          {chatHistory.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-4">
              No follow-up messages yet. Try asking &ldquo;How should I price a 200g murukku pouch?&rdquo;
            </p>
          ) : (
            chatHistory.map((msg, i) => (
              <div
                key={i}
                className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${
                  msg.role === "user"
                    ? "ml-auto max-w-[85%] bg-indigo-600 text-white"
                    : "mr-auto max-w-[90%] border border-slate-200 bg-white text-slate-800 whitespace-pre-wrap"
                }`}
              >
                {msg.text}
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleChat} className="mt-3 flex gap-2">
          <input
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Ask a follow-up question..."
            className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={chatLoading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {chatLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            Ask
          </button>
        </form>
      </section>
    </div>
  );
}

function PlanDetailCard({ planEntry, onSave }) {
  const { plan } = planEntry;
  if (!plan) return null;

  return (
    <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-medium text-indigo-600">
            {planEntry.location} · Budget {planEntry.budget} · {planEntry.interest}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">{plan.title}</h3>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600">
            {plan.summary}
          </p>
        </div>
        {onSave && (
          <button
            onClick={onSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Bookmark className="h-3.5 w-3.5" />
            Save Plan
          </button>
        )}
      </div>

      {/* Tailored Business Ideas */}
      <div>
        <h4 className="mb-3 text-xs font-semibold text-slate-900">Tailored Business Ideas</h4>
        <div className="grid gap-3 md:grid-cols-3">
          {(plan.ideas || []).map((idea, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-slate-900">{idea.name}</p>
                <span className="tabular-nums shrink-0 font-mono text-[11px] font-semibold text-indigo-700">
                  {idea.estimated_startup}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600">{idea.concept}</p>
              <p className="mt-2 text-[11px] text-slate-500">Fit: {idea.why_it_fits}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Segments + Products + Marketing */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 p-4">
          <h5 className="text-xs font-semibold text-slate-900">Target Customers</h5>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-600">
            {(plan.target_customers || []).map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-slate-200 p-4">
          <h5 className="text-xs font-semibold text-slate-900">Suggested Product Lineup</h5>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-600">
            {(plan.suggested_products || []).map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-slate-200 p-4">
          <h5 className="text-xs font-semibold text-slate-900">Local Marketing Ideas</h5>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-600">
            {(plan.marketing_ideas || []).map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Cost Breakdown Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">Startup Cost Item</th>
              <th className="px-4 py-2.5 font-medium">Notes</th>
              <th className="px-4 py-2.5 text-right font-medium">Estimated INR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(plan.cost_breakdown || []).map((row, i) => (
              <tr key={i}>
                <td className="px-4 py-2.5 font-medium text-slate-800">{row.item}</td>
                <td className="px-4 py-2.5 text-slate-500">{row.note || "—"}</td>
                <td className="tabular-nums px-4 py-2.5 text-right font-mono font-semibold text-slate-900">
                  {row.amount_inr}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Step-by-Step Launch Plan */}
      <div>
        <h4 className="mb-3 text-xs font-semibold text-slate-900">Step-by-Step Launch Plan</h4>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(plan.action_plan || []).map((step, i) => (
            <div key={i} className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-indigo-600">
                {step.phase} · {step.timeframe}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{step.steps}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
