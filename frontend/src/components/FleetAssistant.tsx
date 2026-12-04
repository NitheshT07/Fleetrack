import { FormEvent, useRef, useState } from "react";
import { ArrowUp, Check, DollarSign, LoaderCircle, Mic, MicOff, Trash2, TrendingUp, Truck, X, Zap } from "lucide-react";
import { dashboardApi } from "../api/dashboardApi";
import { expenseApi } from "../api/expenseApi";
import { revenueApi } from "../api/revenueApi";
import { vehicleApi } from "../api/vehicleApi";
import { isVoiceCreationCommand, parseVoiceCommand, type ParsedVoiceCommand } from "../utils/voiceCommands";

type VoiceDraft = Exclude<ParsedVoiceCommand, { kind: "vehicle" }> & {
  vehicleId: string;
  date: string;
} | Extract<ParsedVoiceCommand, { kind: "vehicle" }>;

const suggestedQuestions = [
  { label: "Fleet performance", question: "How is my fleet performing this month?", icon: TrendingUp, tone: "performance" },
  { label: "Highest expenses", question: "Where are my expenses highest?", icon: DollarSign, tone: "expenses" },
  { label: "Active vehicles", question: "How many vehicles are active?", icon: Truck, tone: "vehicles" },
];

const normalizeVehicleNo = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

const localDateString = () => {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

export const FleetAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [askedQuestion, setAskedQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [answerPeriod, setAnswerPeriod] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceDraft, setVoiceDraft] = useState<VoiceDraft | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const recognitionRef = useRef<any>(null);

  const askQuestion = async (value: string) => {
    const trimmedQuestion = value.trim();
    if (!trimmedQuestion || loading) return;

    setAskedQuestion(trimmedQuestion);
    setQuestion("");
    setAnswer("");
    setAnswerPeriod("");
    setError("");
    setVoiceDraft(null);
    setLoading(true);

    try {
      const result = await dashboardApi.askAssistant(trimmedQuestion);
      setAnswer(result.answer);
      setAnswerPeriod(result.period);
    } catch (requestError: any) {
      const responseMessage = requestError.response?.data?.message;
      if (requestError.response?.status === 404 && responseMessage?.includes("/api/dashboard/ask")) {
        setError("The deployed API is missing the Fleet AI route. Redeploy the updated backend to enable answers.");
      } else {
        setError(responseMessage || "Couldn't get an answer. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCommandOrQuestion = async (value: string) => {
    const trimmedValue = value.trim();
    if (!trimmedValue || loading || savingDraft) return;

    const parsedCommand = parseVoiceCommand(trimmedValue);

    if (!parsedCommand) {
      if (isVoiceCreationCommand(trimmedValue)) {
        setAskedQuestion(trimmedValue);
        setQuestion("");
        setAnswer("");
        setError("Try: Add 5000 as diesel for vehicle number AB-1234. Add revenue 12000 for trip TR001 for vehicle number AB-1234 from Chennai to Bangalore distance 350. Add vehicle number AB-1234 type Truck model Tata LPT 1613 purchase date 2023-01-15 insurance expiry 2026-01-15.");
        setVoiceDraft(null);
        return;
      }

      await askQuestion(trimmedValue);
      return;
    }

    setAskedQuestion(trimmedValue);
    setQuestion("");
    setAnswer("");
    setAnswerPeriod("");
    setError("");
    setVoiceDraft(null);
    setLoading(true);

    try {
      const response = await vehicleApi.getAll();
      const vehicles = Array.isArray(response.data) ? response.data : [];
      const normalizedRequestedNo = normalizeVehicleNo(parsedCommand.vehicleNo);
      const matches = vehicles.filter((vehicle: any) => normalizeVehicleNo(vehicle.vehicleNo || "") === normalizedRequestedNo);

      if (parsedCommand.kind === "vehicle") {
        if (matches.length > 0) {
          setError(`Vehicle ${parsedCommand.vehicleNo} already exists. Check the vehicle number before adding it.`);
          return;
        }
        setVoiceDraft(parsedCommand);
        return;
      }

      if (matches.length === 0) {
        setError(`I couldn't find vehicle ${parsedCommand.vehicleNo}. Check its number and try again.`);
        return;
      }
      if (matches.length > 1) {
        setError(`More than one vehicle matches ${parsedCommand.vehicleNo}. Use a more specific vehicle number.`);
        return;
      }

      setVoiceDraft({
        ...parsedCommand,
        vehicleId: matches[0]._id || matches[0].id,
        vehicleNo: matches[0].vehicleNo,
        date: localDateString(),
      });
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || "Couldn't look up that vehicle. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const startVoiceInput = () => {
    const SpeechRecognitionConstructor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionConstructor) {
      setError("Voice input isn't supported in this browser. You can type the same command instead.");
      return;
    }

    setError("");
    const recognition = new SpeechRecognitionConstructor();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) void handleCommandOrQuestion(transcript);
    };
    recognition.onerror = (event: any) => {
      setIsListening(false);
      setError(event.error === "not-allowed"
        ? "Allow microphone access in your browser, then try again."
        : "Couldn't hear that clearly. Please try again or type your command.");
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;

    try {
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setError("Couldn't start the microphone. Please try again.");
    }
  };

  const saveVoiceDraft = async () => {
    if (!voiceDraft || savingDraft) return;
    setSavingDraft(true);
    setError("");

    try {
      let result;
      if (voiceDraft.kind === "expense") {
        result = await expenseApi.add({
          vehicleId: voiceDraft.vehicleId,
          category: voiceDraft.category,
          amount: voiceDraft.amount,
          date: voiceDraft.date,
          notes: voiceDraft.notes,
        });
      } else if (voiceDraft.kind === "revenue") {
        result = await revenueApi.add({
          vehicleId: voiceDraft.vehicleId,
          tripId: voiceDraft.tripId,
          amount: voiceDraft.amount,
          date: voiceDraft.date,
          startLocation: voiceDraft.startLocation,
          endLocation: voiceDraft.endLocation,
          distance: voiceDraft.distance,
          notes: voiceDraft.notes,
        });
      } else {
        result = await vehicleApi.add({
          vehicleNo: voiceDraft.vehicleNo,
          type: voiceDraft.type,
          model: voiceDraft.model,
          purchaseDate: voiceDraft.purchaseDate,
          insuranceExpiry: voiceDraft.insuranceExpiry,
          status: voiceDraft.status,
        });
      }
      if (!result.success) throw new Error(result.message || "Expense could not be saved.");

      if (voiceDraft.kind === "expense") {
        setAnswer(`Saved ${voiceDraft.category}${voiceDraft.detail.toLowerCase() !== voiceDraft.category.toLowerCase() ? ` (${voiceDraft.detail})` : ""} expense of ₹${voiceDraft.amount.toLocaleString("en-IN")} for vehicle ${voiceDraft.vehicleNo}.`);
        setAnswerPeriod("Expense saved");
      } else if (voiceDraft.kind === "revenue") {
        setAnswer(`Saved ₹${voiceDraft.amount.toLocaleString("en-IN")} revenue for trip ${voiceDraft.tripId}, vehicle ${voiceDraft.vehicleNo} (${voiceDraft.startLocation} to ${voiceDraft.endLocation}).`);
        setAnswerPeriod("Revenue saved");
      } else {
        setAnswer(`Added ${voiceDraft.type} ${voiceDraft.vehicleNo} (${voiceDraft.model}) to your fleet.`);
        setAnswerPeriod("Vehicle added");
      }
      setVoiceDraft(null);
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || requestError.message || "Couldn't save that record. Please try again.");
    } finally {
      setSavingDraft(false);
    }
  };

  const closeAssistant = () => {
    recognitionRef.current?.stop?.();
    setIsListening(false);
    setIsOpen(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void handleCommandOrQuestion(question);
  };

  return (
    <div className="fleet-assistant-root">
      {isOpen && (
        <section
          id="fleet-assistant-window"
          role="dialog"
          aria-modal="false"
          aria-labelledby="fleet-assistant-title"
          className="fleet-assistant-window flex flex-col overflow-hidden rounded-xl"
        >
          <header className="fleet-assistant-header flex shrink-0 items-center justify-between px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <div className="fleet-assistant-brand-mark rounded-lg">
                <Zap size={24} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 id="fleet-assistant-title" className="truncate text-sm font-semibold text-white">Ask FleetTrack</h2>
                <p className="fleet-assistant-caption text-xs">AI fleet assistant</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {answerPeriod && <span className="fleet-assistant-period text-xs">{answerPeriod}</span>}
              <button
                type="button"
                aria-label="Close FleetTrack assistant"
                title="Close assistant"
                onClick={closeAssistant}
                className="fleet-assistant-close grid size-8 place-items-center rounded-md transition-colors"
              >
                <X size={18} />
              </button>
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {!askedQuestion && (
              <div className="space-y-2">
                {suggestedQuestions.map(({ label, question: suggestedQuestion, icon: Icon, tone }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => void askQuestion(suggestedQuestion)}
                    disabled={loading}
                    className={`fleet-assistant-suggestion fleet-assistant-suggestion--${tone} flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    <span className="fleet-assistant-suggestion-icon grid size-8 shrink-0 place-items-center rounded-md">
                      <Icon size={17} aria-hidden="true" />
                    </span>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}

            {askedQuestion && (
              <div className="space-y-3" aria-live="polite">
                <p className="fleet-assistant-question-bubble ml-auto max-w-[90%] rounded-lg px-3 py-2 text-sm leading-5 text-white">{askedQuestion}</p>
                {loading && <p className="fleet-assistant-thinking text-sm">Thinking...</p>}
                {answer && <p className="fleet-assistant-answer-bubble rounded-lg px-3 py-2 text-sm leading-5">{answer}</p>}
                {voiceDraft && (
                  <div className="fleet-assistant-expense-draft" aria-label={`${voiceDraft.kind} draft review`}>
                    <p className="text-sm font-semibold">Review {voiceDraft.kind}</p>
                    <dl className="fleet-assistant-draft-details">
                      {voiceDraft.kind === "expense" ? <>
                        <dt>Vehicle</dt><dd>{voiceDraft.vehicleNo}</dd>
                        <dt>Category</dt><dd>{voiceDraft.category}{voiceDraft.detail.toLowerCase() !== voiceDraft.category.toLowerCase() ? ` (${voiceDraft.detail})` : ""}</dd>
                        <dt>Amount</dt><dd>₹{voiceDraft.amount.toLocaleString("en-IN")}</dd>
                        <dt>Date</dt><dd>{voiceDraft.date}</dd>
                      </> : voiceDraft.kind === "revenue" ? <>
                        <dt>Vehicle</dt><dd>{voiceDraft.vehicleNo}</dd>
                        <dt>Trip ID</dt><dd>{voiceDraft.tripId}</dd>
                        <dt>Route</dt><dd>{voiceDraft.startLocation} to {voiceDraft.endLocation}</dd>
                        <dt>Distance</dt><dd>{voiceDraft.distance} km</dd>
                        <dt>Revenue</dt><dd>₹{voiceDraft.amount.toLocaleString("en-IN")}</dd>
                        <dt>Date</dt><dd>{voiceDraft.date}</dd>
                      </> : <>
                        <dt>Vehicle</dt><dd>{voiceDraft.vehicleNo}</dd>
                        <dt>Type</dt><dd>{voiceDraft.type}</dd>
                        <dt>Model</dt><dd>{voiceDraft.model}</dd>
                        <dt>Purchase date</dt><dd>{voiceDraft.purchaseDate}</dd>
                        <dt>Insurance expiry</dt><dd>{voiceDraft.insuranceExpiry}</dd>
                        <dt>Status</dt><dd>{voiceDraft.status}</dd>
                      </>}
                    </dl>
                    <div className="fleet-assistant-draft-actions">
                      <button type="button" className="fleet-assistant-discard" onClick={() => setVoiceDraft(null)} disabled={savingDraft}>
                        <Trash2 size={15} aria-hidden="true" /> Discard
                      </button>
                      <button type="button" className="fleet-assistant-confirm" onClick={() => void saveVoiceDraft()} disabled={savingDraft}>
                        {savingDraft ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} aria-hidden="true" />}
                        {savingDraft ? "Saving..." : "Confirm & save"}
                      </button>
                    </div>
                  </div>
                )}
                {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex shrink-0 items-end gap-2 border-t border-gray-100 p-3 dark:border-white/10">
            <label className="sr-only" htmlFor="fleet-question">Ask a question about your fleet</label>
            <button
              type="button"
              className={`fleet-assistant-mic${isListening ? " fleet-assistant-mic--active" : ""}`}
              aria-label={isListening ? "Listening; stop voice input" : "Speak a fleet question or expense command"}
              aria-pressed={isListening}
              title={isListening ? "Listening..." : "Speak a question or expense command"}
              onClick={() => isListening ? recognitionRef.current?.stop?.() : startVoiceInput()}
              disabled={loading || savingDraft}
            >
              {isListening ? <MicOff size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
            </button>
            <textarea
              id="fleet-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void askQuestion(question);
                }
              }}
              maxLength={300}
              rows={1}
              placeholder="Ask about your fleet..."
              className="fleet-assistant-input max-h-24 min-h-10 flex-1 resize-y rounded-md px-3 py-2 text-sm outline-none ring-1 placeholder:text-gray-400"
              disabled={loading || savingDraft}
            />
            <button
              type="submit"
              aria-label={loading ? "Getting an answer" : "Send question"}
              title="Send question"
              disabled={loading || question.trim().length < 4}
              className="fleet-assistant-send rounded-md text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? <LoaderCircle size={18} className="animate-spin" /> : <ArrowUp size={19} />}
            </button>
          </form>
        </section>
      )}

      {!isOpen && (
        <button
          type="button"
          aria-label="Open FleetTrack assistant"
          aria-expanded={false}
          aria-controls="fleet-assistant-window"
          title="Ask FleetTrack"
          onClick={() => setIsOpen(true)}
          className="fleet-assistant-trigger grid place-items-center rounded-full text-white focus-visible:outline-none"
        >
          <span className="fleet-assistant-trigger-mark">
            <Zap size={24} aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  );
};