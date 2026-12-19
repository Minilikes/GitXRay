"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import type { ChatMessage, RepoContext } from "@/lib/types";
import Bot from "./Bot";

const SUGGESTIONS = [
  "Where does the app start?",
  "How do I run this locally?",
  "What are the main modules?",
];

export default function ChatBox({
  context,
  pending,
  clearPending,
}: {
  context: RepoContext;
  pending: string | null;
  clearPending: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages([]);
  }, [context.name]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, busy]);

  useEffect(() => {
    if (!pending || busy) return;
    clearPending();
    void send(pending);
  }, [pending, busy]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: text.trim() },
    ];
    setMessages(nextMessages);
    setInput("");
    setBusy(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages, context }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          result.error || `Assistant request failed (${response.status}).`
        );
      }
      setMessages((current) => [
        ...current,
        { role: "assistant", content: result.reply },
      ]);
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Network error. Check your connection and try again.";
      setMessages((current) => [
        ...current,
        { role: "assistant", content: `Sorry, that failed: ${message}` },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(input);
  }

  return (
    <section className="panel chat" aria-label="Repository assistant">
      <header>
        <Bot size={46} mood={busy ? "thinking" : "idle"} />
        <div>
          <h3>Xray</h3>
          <p>Ask me about {context.name}</p>
        </div>
      </header>
      <div className="msgs" aria-live="polite">
        <div className="bubble bot">
          Hi, I&apos;m Xray. I&apos;ve read this repository. Ask me about any file,
          feature or how to run it.
        </div>
        {messages.length === 0 && (
          <div className="chips">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                disabled={busy}
                onClick={() => void send(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
        {messages.map((message, index) => (
          <div
            key={`${index}-${message.role}`}
            className={`bubble ${message.role === "user" ? "user" : "bot"}`}
          >
            {message.role === "user" ? (
              message.content
            ) : (
              <ReactMarkdown>{message.content}</ReactMarkdown>
            )}
          </div>
        ))}
        {busy && (
          <div className="bubble bot typing" aria-label="Xray is typing">
            <i />
            <i />
            <i />
          </div>
        )}
        <div ref={end} />
      </div>
      <form onSubmit={submit}>
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about a file or feature"
          aria-label="Your question"
          disabled={busy}
        />
        <button className="btn small" type="submit" disabled={busy || !input.trim()}>
          Send
        </button>
      </form>
    </section>
  );
}
