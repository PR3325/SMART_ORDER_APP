import { useEffect, useState } from "react";
import { ArrowRight, RefreshCw, Workflow } from "lucide-react";
import { getAutomationCenter, toggleAutomationRule } from "../api";
import { formatRelativeTime } from "../demoStore";
import { EmptyState, StatusLabel } from "./UiPrimitives";

export default function AutomationCenterPanel({ token, onToast }) {
  const [rules, setRules] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadCenter = async () => {
    setLoading(true);
    try {
      const data = await getAutomationCenter(token);
      setRules(data.rules);
      setLogs(data.logs);
    } catch (err) {
      onToast?.(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCenter();
  }, [token]);

  const handleToggle = async (ruleId) => {
    try {
      const updated = await toggleAutomationRule(token, ruleId);
      setRules((prev) => prev.map((r) => (r.id === ruleId ? updated : r)));
      onToast?.(
        `${updated.name} ${updated.enabled ? "enabled" : "paused"}.`,
        updated.enabled ? "success" : "info"
      );
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Automation Center</h3>
          <p className="text-xs text-slate-500">
            Event-driven notification workflows triggered automatically across wholesale, stock, and homemade orders.
          </p>
        </div>
        <button
          onClick={loadCenter}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Log
        </button>
      </div>

      {/* Rules Grid */}
      <div className="grid gap-3 md:grid-cols-2">
        {rules.map((rule) => (
          <div
            key={rule.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{rule.name}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                    {rule.trigger}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  <span className="text-slate-600">{rule.action}</span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={rule.enabled}
                onClick={() => handleToggle(rule.id)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                  rule.enabled ? "bg-indigo-600" : "bg-slate-300"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                    rule.enabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
              <span>{rule.enabled ? "Active workflow" : "Paused — events will be logged as skipped"}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Event Execution Log */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h4 className="text-sm font-semibold text-slate-900">Recent Automation Runs</h4>
        </div>

        {logs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Workflow}
              title="No automation runs yet"
              description="Place a wholesale order, update an order status, or adjust stock below its reorder level to see live events."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Event</th>
                  <th className="px-4 py-2.5 font-medium">Recipient</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-5 py-2.5 text-right font-medium">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-medium text-slate-800">{entry.event}</td>
                    <td className="px-4 py-3 text-slate-600">{entry.target}</td>
                    <td className="px-4 py-3">
                      <StatusLabel status={entry.status} />
                    </td>
                    <td className="tabular-nums px-5 py-3 text-right text-slate-400">
                      {formatRelativeTime(entry.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
