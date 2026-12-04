import { FormEvent, useState } from "react";
import { ArrowUp, DollarSign, LoaderCircle, TrendingUp, Truck, X, Zap } from "lucide-react";
import { dashboardApi } from "../api/dashboardApi";

const suggestedQuestions = [
  { label: "Fleet performance", question: "How is my fleet performing this month?", icon: TrendingUp, tone: "performance" },
  { label: "Highest expenses", question: "Where are my expenses highest?", icon: DollarSign, tone: "expenses" },
  { label: "Active vehicles", question: "How many vehicles are active?", icon: Truck, tone: "vehicles" },
];

export const FleetAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [askedQuestion, setAskedQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [answerPeriod, setAnswerPeriod] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const askQuestion = async (value: string) => {
    const trimmedQuestion = value.trim();
    if (!trimmedQuestion || loading) return;

    setAskedQuestion(trimmedQuestion);
    setQuestion("");
    setAnswer("");
    setAnswerPeriod("");
    setError("");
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void askQuestion(question);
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
                onClick={() => setIsOpen(false)}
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
                {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex shrink-0 items-end gap-2 border-t border-gray-100 p-3 dark:border-white/10">
            <label className="sr-only" htmlFor="fleet-question">Ask a question about your fleet</label>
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
              disabled={loading}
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