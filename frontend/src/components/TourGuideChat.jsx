import { useEffect, useState } from "react";
import { Bot, Loader2, Send, Sparkles, User } from "lucide-react";

const STARTER_CHIPS = [
  "Explain this like I'm 12",
  "Where is user data stored?",
  "What happens when I click a button?",
];

function buildLocalFallbackAnswer(report, question) {
  const q = question.toLowerCase();
  if (q.includes("12") || q.includes("simple") || q.includes("explain")) {
    return `Imagine ${report.project_name} as a helpful digital assistant: ${report.one_liner} ${report.how_it_works_steps?.[0] || ""}`;
  }
  if (q.includes("store") || q.includes("data") || q.includes("database")) {
    const dbNodes = (report.nodes || []).filter((n) =>
      ["database", "external"].includes((n.role || "").toLowerCase())
    );
    if (dbNodes.length > 0) {
      return dbNodes
        .map((n) => `${n.title}: ${n.plain_english}`)
        .join(" ");
    }
  }
  if (q.includes("click") || q.includes("button") || q.includes("work")) {
    return (report.how_it_works_steps || []).slice(0, 2).join(" ");
  }
  return `Based on ${report.project_name}'s story: ${report.problem_solved} (Tip: Start the FastAPI backend with GEMINI_API_KEY set for live AI Q&A!)`;
}

export function TourGuideChat({ report, apiBaseUrl, selectedFilePath }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMessages([
      {
        role: "assistant",
        content: `Hi! I'm your AI Tour Guide for ${report.project_name}. Ask me anything in everyday English—no coding words required.`,
      },
    ]);
    setInput("");
  }, [report.project_name]);

  async function askQuestion(questionText) {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg = { role: "user", content: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const resp = await fetch(`${apiBaseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guide_context: report.guide_context,
          question: trimmed,
          history: nextHistory.slice(-6),
          repo_url: report.repo_url,
          file_path: selectedFilePath || null,
        }),
      });

      if (!resp.ok) {
        throw new Error(`Backend status ${resp.status}`);
      }

      const data = await resp.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.answer },
      ]);
    } catch {
      const fallback = buildLocalFallbackAnswer(report, trimmed);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: fallback },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    askQuestion(input);
  }

  return (
    <aside className="flex h-full min-h-[540px] flex-col rounded-2xl border border-slate-800 bg-slate-900/80 shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">AI Tour Guide</div>
            <div className="text-[11px] text-slate-400">
              Powered by configurable Gemini
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-400/25 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
          <Sparkles className="h-2.5 w-2.5" />
          Jargon-Free
        </span>
      </div>

      {/* Starter Chips */}
      <div className="border-b border-slate-800/80 bg-slate-950/40 px-4 py-3">
        <div className="text-[11px] font-medium text-slate-400 mb-2">
          Try asking:
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STARTER_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={loading}
              onClick={() => askQuestion(chip)}
              className="rounded-full border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-200 transition hover:bg-sky-500/20 disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((msg, idx) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={idx}
              className={`flex items-start gap-2.5 ${
                isUser ? "flex-row-reverse" : ""
              }`}
            >
              <div
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                  isUser
                    ? "border-slate-700 bg-slate-800 text-slate-200"
                    : "border-sky-400/30 bg-sky-500/15 text-sky-300"
                }`}
              >
                {isUser ? (
                  <User className="h-3.5 w-3.5" />
                ) : (
                  <Bot className="h-3.5 w-3.5" />
                )}
              </div>
              <div
                className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? "bg-sky-500 text-slate-950 font-medium"
                    : "border border-slate-800 bg-slate-950/80 text-slate-200"
                }`}
              >
                {msg.content}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400 pl-9">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
            Thinking in plain English...
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-800 bg-slate-900/90 p-3 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything about this project..."
          className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500 text-slate-950 transition hover:bg-sky-400 disabled:opacity-40"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </aside>
  );
}
