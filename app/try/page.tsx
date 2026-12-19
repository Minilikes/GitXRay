"use client";

import { FormEvent, useState } from "react";
import ReactMarkdown from "react-markdown";
import Bot from "@/components/Bot";
import ChatBox from "@/components/ChatBox";
import Loader from "@/components/Loader";
import Nav from "@/components/Nav";
import Preview from "@/components/Preview";
import TreeView from "@/components/TreeView";
import type { ExplanationLevel, RepoAnalysis } from "@/lib/types";

const LANG_COLORS = [
  "#e5631a",
  "#c9a227",
  "#8a5a3c",
  "#d98f5c",
  "#5e7a4a",
  "#b4410f",
  "#a39070",
];
const EXAMPLES = ["expressjs/express", "pallets/flask", "vercel/swr"];
type Stage = "input" | "loading" | "results";
type ResultTab = "overview" | "structure" | "preview";

export default function Try() {
  const [url, setUrl] = useState("");
  const [level, setLevel] = useState<ExplanationLevel>("beginner");
  const [stage, setStage] = useState<Stage>("input");
  const [data, setData] = useState<RepoAnalysis | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<ResultTab>("overview");
  const [pending, setPending] = useState<string | null>(null);

  async function analyze(link = url, selectedLevel = level) {
    if (!link.trim() || stage === "loading") {
      if (!link.trim()) setError("Paste a GitHub repository link first.");
      return;
    }
    setStage("loading");
    setError("");
    setPending(null);
    try {
      const [response] = await Promise.all([
        fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: link, level: selectedLevel }),
        }),
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          result.error || `Analysis failed (${response.status}).`
        );
      }
      setUrl(link.trim());
      setData(result as RepoAnalysis);
      setTab("overview");
      setStage("results");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not analyze that repository."
      );
      setStage("input");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void analyze();
  }

  const languages = data ? Object.entries(data.langs) : [];
  const languageTotal = languages.reduce((sum, [, bytes]) => sum + bytes, 0);
  const shortName = url
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\/$/, "");

  return (
    <>
      <Nav onTry />
      <main className="container stagewrap">
        {stage === "input" && (
          <section className="askcard fade">
            <Bot size={150} wave />
            <h1>Which repository should I look at?</h1>
            <p className="lead">Paste the link of a public GitHub project.</p>
            <form className="form" onSubmit={submit}>
              <input
                type="url"
                required
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://github.com/owner/repository"
                aria-label="GitHub repository link"
                autoFocus
              />
              <button className="btn" type="submit">
                Scan repository
              </button>
            </form>
            {error && (
              <p className="err" role="alert">
                {error}
              </p>
            )}
            <div className="chips center">
              <span>Or try</span>
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    const link = `https://github.com/${example}`;
                    setUrl(link);
                    void analyze(link);
                  }}
                >
                  {example}
                </button>
              ))}
            </div>
          </section>
        )}

        {stage === "loading" && (
          <div className="fade">
            <Loader repo={shortName || "your repository"} />
          </div>
        )}

        {stage === "results" && data && (
          <div className="fade">
            <div className="resulthead">
              <button
                className="textlink"
                type="button"
                onClick={() => setStage("input")}
              >
                Scan another repository
              </button>
            </div>
            <div className="grid">
              <section className="panel">
                <div className="meta">
                  <div>
                    <h2>{data.info.name}</h2>
                    <p>
                      {data.info.description || "No description provided."}{" "}
                      Stars: {data.info.stars}, forks: {data.info.forks}.
                    </p>
                  </div>
                  <div className="seg" role="group" aria-label="Explanation style">
                    <button
                      type="button"
                      aria-pressed={level === "beginner"}
                      onClick={() => {
                        setLevel("beginner");
                        if (level !== "beginner") {
                          void analyze(url, "beginner");
                        }
                      }}
                    >
                      Beginner
                    </button>
                    <button
                      type="button"
                      aria-pressed={level === "interview"}
                      onClick={() => {
                        setLevel("interview");
                        if (level !== "interview") {
                          void analyze(url, "interview");
                        }
                      }}
                    >
                      Interview
                    </button>
                  </div>
                </div>

                {languageTotal > 0 && (
                  <div>
                    <div className="langbar" aria-hidden="true">
                      {languages.map(([language, bytes], index) => (
                        <span
                          key={language}
                          style={{
                            width: `${(bytes / languageTotal) * 100}%`,
                            background:
                              LANG_COLORS[index % LANG_COLORS.length],
                          }}
                        />
                      ))}
                    </div>
                    <div className="legend">
                      {languages.slice(0, 6).map(([language, bytes], index) => (
                        <span key={language}>
                          <i
                            style={{
                              background:
                                LANG_COLORS[index % LANG_COLORS.length],
                            }}
                          />
                          {language}{" "}
                          {Math.round((bytes / languageTotal) * 100)}%
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div
                  className="tabs"
                  role="tablist"
                  aria-label="Repository views"
                  style={{ marginTop: 18 }}
                >
                  {(["overview", "structure", "preview"] as const).map(
                    (view) => (
                      <button
                        key={view}
                        type="button"
                        role="tab"
                        aria-selected={tab === view}
                        className="tab"
                        onClick={() => setTab(view)}
                      >
                        {view === "overview"
                          ? "Explanation"
                          : view === "structure"
                            ? "File structure"
                            : "Preview"}
                      </button>
                    )
                  )}
                </div>

                {tab === "overview" && (
                  <div className="md">
                    <ReactMarkdown>{data.explanation}</ReactMarkdown>
                  </div>
                )}
                {tab === "structure" && (
                  <>
                    {data.truncated && (
                      <p className="err">
                        This repository is large, so the file map is partial.
                      </p>
                    )}
                    <TreeView
                      tree={data.tree}
                      onSelect={(path) =>
                        setPending(
                          `Explain what ${path} does and how it fits into the project.`
                        )
                      }
                    />
                  </>
                )}
                {tab === "preview" && (
                  <Preview preview={data.preview} url={data.info.url} />
                )}
              </section>
              <ChatBox
                context={data.context}
                pending={pending}
                clearPending={() => setPending(null)}
              />
            </div>
          </div>
        )}
      </main>
    </>
  );
}
