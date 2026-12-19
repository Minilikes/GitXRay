import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  GitBranch,
  FolderTree,
  Layout,
  Loader2,
  Network,
  Search,
  Sparkles,
} from "lucide-react";

import { AnimatedBlueprint } from "./components/AnimatedBlueprint.jsx";
import { SummaryCard } from "./components/SummaryCard.jsx";
import { TourGuideChat } from "./components/TourGuideChat.jsx";
import { RepoFileTree } from "./components/RepoFileTree.jsx";
import { WireframePreview } from "./components/WireframePreview.jsx";
import { DEMO_REPOS } from "./data/demoReports.js";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const STORAGE_KEY = "gitxray:last_session_v1";

const TABS = [
  { id: "summary", label: "Plain-English Summary", icon: BookOpen },
  { id: "files", label: "Repository Files", icon: FolderTree },
  { id: "blueprint", label: "Animated Blueprint", icon: Network },
  { id: "preview", label: "App Preview Mockup", icon: Layout },
];

export default function App() {
  const [repoUrl, setRepoUrl] = useState(DEMO_REPOS[0].repoUrl);
  const [activeDemoId, setActiveDemoId] = useState(DEMO_REPOS[0].id);
  const [report, setReport] = useState(DEMO_REPOS[0].report);
  const [activeTab, setActiveTab] = useState("summary");
  const [selectedFilePath, setSelectedFilePath] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.report && parsed?.repoUrl) {
          setReport(parsed.report);
          setRepoUrl(parsed.repoUrl);
          setActiveDemoId(parsed.demoId || null);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  function persistSession(nextUrl, nextReport, demoId = null) {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ repoUrl: nextUrl, report: nextReport, demoId })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  function handleSelectDemo(demo) {
    setError("");
    setActiveDemoId(demo.id);
    setRepoUrl(demo.repoUrl);
    setReport(demo.report);
    setSelectedFilePath("");
    persistSession(demo.repoUrl, demo.report, demo.id);
  }

  async function handleAnalyze(e) {
    e.preventDefault();
    const trimmed = repoUrl.trim();
    if (!trimmed) return;

    // If user submits one of the built-in demo URLs, load it instantaneously
    const matchingDemo = DEMO_REPOS.find(
      (d) => d.repoUrl.toLowerCase() === trimmed.toLowerCase()
    );
    if (matchingDemo) {
      handleSelectDemo(matchingDemo);
      return;
    }

    setLoading(true);
    setError("");
    setActiveDemoId(null);
    setSelectedFilePath("");

    try {
      const resp = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data.detail || `Analysis failed (HTTP ${resp.status})`);
      }

      setReport(data);
      persistSession(trimmed, data, null);
      setActiveTab("summary");
    } catch (err) {
      setError(
        err.message ||
          "Could not reach the GitXRay backend. Make sure FastAPI is running on port 8000."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Subtle atmospheric glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-gradient-to-b from-sky-500/10 via-indigo-500/5 to-transparent" />

      {/* Header */}
      <header className="relative border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-slate-950 shadow-lg shadow-sky-500/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                GitXRay
              </h1>
              <p className="text-xs text-slate-400">
                Any GitHub repo turned into a plain-English visual story
              </p>
            </div>
          </div>

          <a
            href={repoUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3.5 py-1.5 text-xs text-slate-300 hover:border-sky-400/40 hover:text-white transition"
          >
            <GitBranch className="h-3.5 w-3.5 text-sky-400" />
            <span className="max-w-[240px] truncate">{repoUrl}</span>
          </a>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* URL Input + Pre-loaded Demo Switcher */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6 shadow-xl space-y-4">
          <form onSubmit={handleAnalyze} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="url"
                required
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="Paste any public GitHub link (e.g. https://github.com/tiangolo/fastapi)"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:bg-sky-400 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  X-Raying Repo...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  X-Ray Repo
                </>
              )}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-400 mr-1">
              Try a pre-loaded story:
            </span>
            {DEMO_REPOS.map((demo) => {
              const isActive = activeDemoId === demo.id;
              return (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => handleSelectDemo(demo)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                    isActive
                      ? "border-sky-400/60 bg-sky-500/20 text-sky-200"
                      : "border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-600 hover:text-white"
                  }`}
                >
                  <span>{demo.label}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                    {demo.tag}
                  </span>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs sm:text-sm text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Main Workspace: 3 Story Tabs + Docked AI Tour Guide */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 space-y-5">
            {/* Navigation Tabs */}
            <nav className="flex flex-wrap gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-2">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-1 min-w-[160px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
                      isActive
                        ? "bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20"
                        : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {/* Active Story View */}
            {activeTab === "summary" && (
              <SummaryCard
                report={report}
                onOpenBlueprint={() => setActiveTab("blueprint")}
              />
            )}
            {activeTab === "blueprint" && <AnimatedBlueprint report={report} />}
            {activeTab === "files" && (
              <RepoFileTree
                report={report}
                apiBaseUrl={API_BASE_URL}
                onSelectFile={setSelectedFilePath}
              />
            )}
            {activeTab === "preview" && <WireframePreview report={report} />}
          </div>

          {/* Docked AI Tour Guide */}
          <div className="xl:col-span-4 xl:sticky xl:top-6">
            <TourGuideChat
              report={report}
              apiBaseUrl={API_BASE_URL}
              selectedFilePath={selectedFilePath}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
