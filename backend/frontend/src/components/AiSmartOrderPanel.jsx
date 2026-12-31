import { useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { aiParseOrderList } from "../api";
import { useLanguage } from "../i18n";
import { StatusLabel } from "./UiPrimitives";

const PIPELINE_STEPS = [
  { id: "input", label: "Input" },
  { id: "extract", label: "Extraction" },
  { id: "validate", label: "Catalogue Match" },
  { id: "review", label: "Human Review" },
  { id: "ready", label: "Ready to Submit" },
];

const EXAMPLE_PROMPTS = [
  "rice 50, toor 15kg, sugar 25 kg, oil 10L",
  "ponni rice 40kg, crystal salt 20 packets, sunflower oil 15 litre",
  "salt, wheat atta 12kg, organic masala mix 5 box",
];

export default function AiSmartOrderPanel({
  wholesalerName,
  catalogue,
  onAddReviewedItems,
  onToast,
}) {
  const { lang, languageMeta, t } = useLanguage();
  const [textInput, setTextInput] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [imageBase64, setImageBase64] = useState("");
  const [imageMimeType, setImageMimeType] = useState("");
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [extractedItems, setExtractedItems] = useState([]);
  const [summary, setSummary] = useState("");
  const recognitionRef = useRef(null);
  const fileInputRef = useRef(null);

  const hasUnresolvedReview = extractedItems.some(
    (item) =>
      !item.product_name?.trim() ||
      item.quantity === null ||
      item.quantity === "" ||
      Number(item.quantity) <= 0
  );

  const handleToggleVoice = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError("Voice recognition is not supported in this browser. Try Chrome or type your list.");
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    setError("");
    const recognition = new SpeechRec();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(" ");
      setTextInput((prev) => (prev ? `${prev}, ${transcript}` : transcript));
      onToast?.(`Voice list captured (${languageMeta.nativeLabel}).`, "success");
    };
    recognition.onerror = (event) => {
      setError(`Voice input error: ${event.error || "Please try again."}`);
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setError("Please upload a JPEG, PNG, or WebP photo.");
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError("Image size must be under 6 MB.");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      setImagePreview(dataUrl);
      setImageBase64(dataUrl);
      setImageMimeType(file.type);
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImagePreview("");
    setImageBase64("");
    setImageMimeType("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleExtract = async () => {
    if (!textInput.trim() && !imageBase64) {
      setError("Type a list, dictate via voice, or upload a handwritten photo first.");
      return;
    }
    setError("");
    setLoading(true);
    setSummary("");
    setActiveStepIndex(1);

    try {
      const stepTimer = setTimeout(() => setActiveStepIndex(2), 450);
      const data = await aiParseOrderList({
        text: textInput,
        imageBase64,
        imageMimeType,
        catalogue,
        language: lang,
      });
      clearTimeout(stepTimer);
      setExtractedItems(
        (data.items || []).map((item, idx) => ({
          ...item,
          localId: `${Date.now()}_${idx}`,
          quantity: item.quantity === null || item.quantity === undefined ? "" : item.quantity,
        }))
      );
      setSummary(data.extraction_summary || "");
      setActiveStepIndex(3);
      if ((data.items || []).length === 0) {
        setError("No readable grocery items were detected. Try a clearer list or photo.");
      } else {
        onToast?.(
          `Extracted ${data.items.length} item(s). Please review before adding.`,
          data.stats?.needs_review > 0 ? "warning" : "success"
        );
      }
    } catch (err) {
      setError(err.message);
      setActiveStepIndex(0);
    } finally {
      setLoading(false);
    }
  };

  const handleEditRow = (localId, field, value) => {
    setExtractedItems((prev) =>
      prev.map((item) => {
        if (item.localId !== localId) return item;
        const next = { ...item, [field]: value };
        // Re-evaluate status cleanly when user fixes name or qty
        const hasValidQty = next.quantity !== "" && Number(next.quantity) > 0;
        if (next.product_name?.trim() && hasValidQty && next.match_status === "needs_review") {
          next.match_status = next.matched_product_id ? "matched" : "unmatched";
          next.reason = "Reviewed and confirmed by retailer";
        } else if (!hasValidQty || !next.product_name?.trim()) {
          next.match_status = "needs_review";
          next.reason = !hasValidQty ? "Quantity is required before submitting" : "Product name required";
        }
        return next;
      })
    );
  };

  const handleRemoveRow = (localId) => {
    setExtractedItems((prev) => prev.filter((item) => item.localId !== localId));
  };

  const handleApproveAndAdd = () => {
    if (extractedItems.length === 0) return;
    if (hasUnresolvedReview) {
      setError("Please fill in or remove any row missing a product name or quantity.");
      return;
    }
    const cleanItems = extractedItems.map((item) => ({
      product_id: item.matched_product_id || null,
      product_name: item.product_name.trim(),
      requested_qty: Number(item.quantity),
      unit: item.unit?.trim() || "kg",
    }));
    onAddReviewedItems(cleanItems);
    setActiveStepIndex(4);
    onToast?.(`Added ${cleanItems.length} reviewed item(s) to your grocery list.`, "success");
    setTimeout(() => {
      setExtractedItems([]);
      setTextInput("");
      clearImage();
      setSummary("");
      setActiveStepIndex(0);
    }, 800);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <h4 className="text-sm font-semibold text-slate-900">AI Smart Order Agent</h4>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Paste messy text, speak in English (India), or upload a handwritten list for{" "}
            <span className="font-medium text-slate-700">{wholesalerName}</span>. You review every line before adding.
          </p>
        </div>
      </div>

      {/* LangGraph-style Visual Step Tracker */}
      <div className="mt-4 overflow-x-auto pb-1">
        <div className="flex min-w-max items-center gap-1.5">
          {PIPELINE_STEPS.map((step, idx) => {
            const done = idx < activeStepIndex;
            const current = idx === activeStepIndex;
            return (
              <div key={step.id} className="flex items-center gap-1.5">
                <div
                  className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    done
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : current
                        ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-slate-50 text-slate-400"
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <span className="tabular-nums text-[11px] font-semibold">{idx + 1}</span>
                  )}
                  <span>{step.label}</span>
                </div>
                {idx < PIPELINE_STEPS.length - 1 && (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Input Area */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="relative">
            <textarea
              rows={3}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Example: rice 50, toor 15kg, sugar 25 kg, oil 10L"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-400">Try:</span>
            {EXAMPLE_PROMPTS.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setTextInput(ex)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={handleToggleVoice}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
              listening
                ? "border-red-300 bg-red-50 text-red-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            {listening ? `${t("stopListening")} (${languageMeta.nativeLabel})` : `${t("voiceInput")} (${languageMeta.nativeLabel})`}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {imagePreview ? <Camera className="h-3.5 w-3.5 text-emerald-600" /> : <Upload className="h-3.5 w-3.5" />}
            {imagePreview ? "Replace Handwritten Photo" : "Upload Handwritten Photo"}
          </button>

          {imagePreview && (
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-1.5">
              <img
                src={imagePreview}
                alt="Handwritten grocery list preview"
                className="h-10 w-10 rounded object-cover"
              />
              <span className="flex-1 truncate text-[11px] text-slate-600">Photo attached</span>
              <button
                type="button"
                onClick={clearImage}
                className="rounded p-1 text-slate-400 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleExtract}
            disabled={loading}
            className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {loading ? "Extracting with Gemini..." : "Extract & Match Items"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Human-in-the-loop Review Table */}
      {extractedItems.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h5 className="text-xs font-semibold text-slate-900">Human Review Required</h5>
              <p className="text-xs text-slate-500">
                {summary || "Check every extracted item below before adding to your wholesale order."}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>
                {extractedItems.filter((i) => i.match_status === "matched").length} matched
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {extractedItems.filter((i) => i.match_status === "unmatched").length} unmatched
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-amber-700">
                {extractedItems.filter((i) => i.match_status === "needs_review").length} needs review
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">Product Name</th>
                  <th className="w-28 px-3 py-2 font-medium">Quantity</th>
                  <th className="w-28 px-3 py-2 font-medium">Unit</th>
                  <th className="w-32 px-3 py-2 font-medium">Match Status</th>
                  <th className="px-3 py-2 font-medium">Note</th>
                  <th className="w-10 px-2 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {extractedItems.map((item) => (
                  <tr
                    key={item.localId}
                    className={item.match_status === "needs_review" ? "bg-amber-50/40" : "bg-white"}
                  >
                    <td className="px-3 py-2">
                      <input
                        value={item.product_name}
                        onChange={(e) => handleEditRow(item.localId, "product_name", e.target.value)}
                        className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="0.1"
                        step="0.5"
                        placeholder="Qty?"
                        value={item.quantity}
                        onChange={(e) => handleEditRow(item.localId, "quantity", e.target.value)}
                        className={`tabular-nums w-full rounded-md border px-2 py-1.5 text-xs focus:border-indigo-500 focus:outline-none ${
                          item.quantity === "" || Number(item.quantity) <= 0
                            ? "border-amber-400 bg-amber-50"
                            : "border-slate-200 bg-white"
                        }`}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={item.unit}
                        onChange={(e) => handleEditRow(item.localId, "unit", e.target.value)}
                        className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <StatusLabel status={item.match_status} />
                    </td>
                    <td className="px-3 py-2 text-[11px] text-slate-500">
                      {item.reason || item.notes || "—"}
                    </td>
                    <td className="px-2 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(item.localId)}
                        title="Remove row"
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            {hasUnresolvedReview ? (
              <p className="text-xs text-amber-700">
                Fill missing quantities or remove unclear rows before confirming.
              </p>
            ) : (
              <p className="text-xs text-emerald-700">All items reviewed and ready to add.</p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setExtractedItems([]);
                  setActiveStepIndex(0);
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={handleApproveAndAdd}
                disabled={hasUnresolvedReview}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Reviewed Items to List
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
