import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { aiRetailerBuddy } from "../api";
import { speakText, stopSpeaking, useLanguage } from "../i18n";

const TTS_PREF_KEY = "smartorder_buddy_tts";

export default function SmartOrderBuddy({
  user,
  orders,
  wholesalers,
  preferredIds,
  notifications,
  recentItems,
  liftForCartBar = false,
  onSendItemsToList,
  onToast,
}) {
  const { lang, languageMeta, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [readAloud, setReadAloud] = useState(() => {
    try {
      const saved = localStorage.getItem(TTS_PREF_KEY);
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [error, setError] = useState("");
  const [messages, setMessages] = useState([]);
  const recognitionRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(TTS_PREF_KEY, String(readAloud));
    } catch {
      // ignore
    }
    if (!readAloud) {
      stopSpeaking();
      setSpeaking(false);
    }
  }, [readAloud]);

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      setSpeaking(false);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      setListening(false);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSpeakReply = (text) => {
    if (!readAloud || !text) return;
    setSpeaking(true);
    const started = speakText(text, lang, () => setSpeaking(false));
    if (!started) setSpeaking(false);
  };

  const buildRetailerContext = () => {
    // Strictly scoped to the logged-in retailer — NO prices, NO other users
    const prefNames = wholesalers
      .filter((w) => preferredIds.includes(w.user_id))
      .map((w) => w.shop_name);

    return {
      shop_name: user?.shop_label || user?.name || "Retailer",
      city: user?.city || "",
      preferred_wholesalers: prefNames,
      my_orders: orders.slice(0, 10).map((o) => ({
        id: o.id,
        wholesaler: o.wholesaler_name || "",
        status: o.status,
        created_at: o.created_at,
        items: (o.items || []).map((i) => ({
          product_name: i.product_name,
          requested_qty: i.requested_qty,
          unit: i.unit,
        })),
      })),
      unread_notifications: (notifications || [])
        .filter((n) => !n.is_read)
        .slice(0, 6)
        .map((n) => ({ title: n.title, message: n.message })),
      recent_items: (recentItems || []).slice(0, 12).map((r) => ({
        name: r.name,
        last_qty: r.lastQty,
        unit: r.unit,
      })),
    };
  };

  const sendMessage = async (rawText) => {
    const clean = String(rawText || "").trim();
    if (!clean || loading) return;
    setError("");
    setTextInput("");
    stopSpeaking();
    setSpeaking(false);

    const userMsg = { id: `u_${Date.now()}`, role: "user", text: clean };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const data = await aiRetailerBuddy({
        message: clean,
        language: lang,
        retailerContext: buildRetailerContext(),
        history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
      });

      const suggestedItems = Array.isArray(data.suggested_items)
        ? data.suggested_items.map((item, idx) => ({
            localId: `si_${Date.now()}_${idx}`,
            product_name: String(item.product_name || "").trim(),
            quantity:
              item.quantity === null || item.quantity === undefined || item.quantity === ""
                ? ""
                : String(item.quantity),
            unit: String(item.unit || "kg").trim() || "kg",
            needs_review: Boolean(item.needs_review) || item.quantity === null || item.quantity === undefined,
          }))
        : [];

      const buddyMsg = {
        id: `a_${Date.now()}`,
        role: "assistant",
        text: data.reply || "",
        actionTitle: data.action_title || "",
        suggestedItems,
        sentToList: false,
      };
      setMessages([...nextHistory, buddyMsg]);
      handleSpeakReply(buddyMsg.text);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleMic = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError("Voice recognition is not available in this browser. Please use Chrome or type below.");
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    stopSpeaking();
    setSpeaking(false);
    setError("");

    const recognition = new SpeechRec();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(" ")
        .trim();
      if (transcript) {
        sendMessage(transcript);
      }
    };
    recognition.onerror = (event) => {
      if (event.error !== "aborted") {
        setError(`Voice input error: ${event.error || "Please try again."}`);
      }
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const handleEditActionItem = (msgId, localId, field, value) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId) return m;
        return {
          ...m,
          suggestedItems: m.suggestedItems.map((it) => {
            if (it.localId !== localId) return it;
            const updated = { ...it, [field]: value };
            const validQty = updated.quantity !== "" && Number(updated.quantity) > 0;
            updated.needs_review = !updated.product_name.trim() || !validQty;
            return updated;
          }),
        };
      })
    );
  };

  const handleRemoveActionItem = (msgId, localId) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId) return m;
        return {
          ...m,
          suggestedItems: m.suggestedItems.filter((it) => it.localId !== localId),
        };
      })
    );
  };

  const handleSendCardToList = (msg) => {
    const items = msg.suggestedItems || [];
    if (items.length === 0) return;
    const hasMissing = items.some(
      (i) => !i.product_name.trim() || i.quantity === "" || Number(i.quantity) <= 0
    );
    if (hasMissing) {
      setError(t("needsReviewQty", "Please enter quantity for all items before sending."));
      return;
    }
    const clean = items.map((i) => ({
      product_id: null,
      product_name: i.product_name.trim(),
      requested_qty: Number(i.quantity),
      unit: i.unit.trim() || "kg",
    }));
    onSendItemsToList?.(clean);
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, sentToList: true } : m))
    );
    onToast?.(
      `${clean.length} item(s) added to your draft grocery list for review.`,
      "success"
    );
  };

  const quickPrompts = [
    { key: "quick_status", text: t("quick_status") },
    { key: "quick_last", text: t("quick_last") },
    { key: "quick_list", text: t("quick_list") },
    { key: "quick_tips", text: t("quick_tips") },
    { key: "quick_chat", text: t("quick_chat") },
  ];

  return (
    <>
      {/* Prominent Floating Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t("talkToAssistant")}
          className={`fixed right-4 z-30 inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-xl transition hover:bg-indigo-700 active:scale-[0.98] sm:right-6 ${
            liftForCartBar ? "bottom-24" : "bottom-5"
          }`}
        >
          <Mic className="h-5 w-5 shrink-0" />
          <span className="whitespace-nowrap">{t("talkToAssistant")}</span>
        </button>
      )}

      {/* Voice-First Assistant Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setOpen(false)}
          />

          <aside
            role="dialog"
            aria-label={t("buddyName")}
            className="relative z-10 flex h-[88vh] w-full flex-col rounded-t-2xl border-t border-slate-200 bg-white shadow-2xl sm:h-full sm:max-w-md sm:rounded-none sm:border-t-0 sm:border-l"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5">
              <div className="min-w-0">
                <h3 className="truncate text-base font-semibold text-slate-900">
                  {t("buddyName")}
                </h3>
                <p className="truncate text-xs text-slate-500">
                  {t("buddySubtitle")} · {languageMeta.nativeLabel}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {speaking && (
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setSpeaking(false);
                    }}
                    className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800"
                  >
                    {t("stopSpeaking")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReadAloud((v) => !v)}
                  title={t("readAloud")}
                  aria-label={t("readAloud")}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${
                    readAloud
                      ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  {readAloud ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">{t("readAloud")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close assistant"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Conversation Feed */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4">
              {/* Greeting */}
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-800">
                <p>{t("buddyGreeting")}</p>
              </div>

              {/* Big One-Tap Quick Buttons */}
              <div className="flex flex-wrap gap-2">
                {quickPrompts.map((qp) => (
                  <button
                    key={qp.key}
                    type="button"
                    disabled={loading}
                    onClick={() => sendMessage(qp.text)}
                    className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-left text-xs font-medium text-slate-800 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                  >
                    {qp.text}
                  </button>
                ))}
              </div>

              {/* Chat History */}
              {messages.map((msg) => (
                <div key={msg.id} className="space-y-2">
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "ml-auto max-w-[85%] bg-indigo-600 text-white"
                        : "mr-auto max-w-[94%] border border-slate-200 bg-white text-slate-800"
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.role === "assistant" && (
                      <button
                        type="button"
                        onClick={() => {
                          setSpeaking(true);
                          const ok = speakText(msg.text, lang, () => setSpeaking(false));
                          if (!ok) setSpeaking(false);
                        }}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        {t("readAloud")}
                      </button>
                    )}
                  </div>

                  {/* Editable Action Card for Grocery List / Reorder */}
                  {msg.role === "assistant" &&
                    Array.isArray(msg.suggestedItems) &&
                    msg.suggestedItems.length > 0 && (
                      <div className="rounded-xl border border-indigo-200 bg-white p-3.5 shadow-xs">
                        <div className="mb-2.5 flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900">
                            {msg.actionTitle || t("yourGroceryList")}
                          </p>
                          <span className="tabular-nums text-[11px] text-slate-500">
                            {msg.suggestedItems.length} item(s)
                          </span>
                        </div>

                        <div className="space-y-2">
                          {msg.suggestedItems.map((it) => (
                            <div
                              key={it.localId}
                              className={`flex items-center gap-1.5 rounded-lg border p-2 ${
                                it.needs_review
                                  ? "border-amber-300 bg-amber-50/60"
                                  : "border-slate-200 bg-slate-50/70"
                              }`}
                            >
                              <input
                                value={it.product_name}
                                disabled={msg.sentToList}
                                onChange={(e) =>
                                  handleEditActionItem(msg.id, it.localId, "product_name", e.target.value)
                                }
                                className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 py-1.5 text-xs focus:border-indigo-500 focus:outline-none disabled:bg-slate-100"
                              />
                              <input
                                type="number"
                                min="0.5"
                                step="0.5"
                                placeholder="Qty"
                                disabled={msg.sentToList}
                                value={it.quantity}
                                onChange={(e) =>
                                  handleEditActionItem(msg.id, it.localId, "quantity", e.target.value)
                                }
                                className={`tabular-nums w-16 rounded border px-2 py-1.5 text-xs focus:border-indigo-500 focus:outline-none disabled:bg-slate-100 ${
                                  it.needs_review
                                    ? "border-amber-400 bg-amber-50"
                                    : "border-slate-200 bg-white"
                                }`}
                              />
                              <input
                                value={it.unit}
                                disabled={msg.sentToList}
                                onChange={(e) =>
                                  handleEditActionItem(msg.id, it.localId, "unit", e.target.value)
                                }
                                className="w-14 rounded border border-slate-200 bg-white px-1.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none disabled:bg-slate-100"
                              />
                              {!msg.sentToList && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveActionItem(msg.id, it.localId)}
                                  aria-label="Remove item"
                                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>

                        {msg.sentToList ? (
                          <div className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-emerald-50 py-2 text-xs font-semibold text-emerald-700">
                            <Check className="h-4 w-4" />
                            Added to your grocery list
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSendCardToList(msg)}
                            className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                          >
                            <Plus className="h-4 w-4" />
                            {t("sendToGroceryList")}
                          </button>
                        )}
                      </div>
                    )}
                </div>
              ))}

              {loading && (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-600">
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                  {t("thinking")}
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Bottom Voice-First Control Bar */}
            <div className="border-t border-slate-200 bg-white p-4 space-y-3">
              <button
                type="button"
                onClick={handleToggleMic}
                disabled={loading}
                className={`relative flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-xl text-sm font-semibold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-50 ${
                  listening
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-indigo-600 hover:bg-indigo-700"
                }`}
              >
                {listening && (
                  <span className="absolute inset-0 animate-ping rounded-xl bg-red-400/30" />
                )}
                {listening ? (
                  <>
                    <MicOff className="relative h-5 w-5" />
                    <span className="relative">{t("listening")} — {t("stopSpeaking")}</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-5 w-5" />
                    <span>
                      {t("tapToSpeak")} ({languageMeta.nativeLabel})
                    </span>
                  </>
                )}
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(textInput);
                }}
                className="flex gap-2"
              >
                <input
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={t("typePlaceholder")}
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !textInput.trim()}
                  aria-label={t("send")}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition hover:bg-slate-700 disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
