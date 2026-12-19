import {
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Lock,
  ShieldCheck,
  Terminal as TerminalIcon,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";

function renderSectionBlock(section, index) {
  const type = (section.section_type || "cards").toLowerCase();
  const items = section.items || [];

  if (type === "navbar") {
    return (
      <div
        key={index}
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-3"
      >
        <div className="flex items-center gap-2 font-semibold text-white">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
          {section.heading}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {items.map((item, i) => (
            <span
              key={i}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                i === items.length - 1
                  ? "bg-sky-500/20 text-sky-300 border border-sky-400/30"
                  : "text-slate-300 bg-slate-800/70"
              }`}
            >
              {item}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (type === "hero") {
    return (
      <div
        key={index}
        className="rounded-xl border border-sky-500/20 bg-gradient-to-br from-sky-950/40 via-slate-900 to-slate-900 p-6 text-center"
      >
        <h4 className="text-lg sm:text-xl font-bold text-white">
          {section.heading}
        </h4>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {items.map((item, i) => (
            <span
              key={i}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                i === 0
                  ? "bg-sky-500 text-slate-950 font-semibold"
                  : "border border-slate-700 bg-slate-800/80 text-slate-300"
              }`}
            >
              {item}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (type === "form") {
    const buttonLabel = items.length > 1 ? items[items.length - 1] : "Submit";
    const fieldItems = items.length > 1 ? items.slice(0, -1) : items;

    return (
      <div
        key={index}
        className="rounded-xl border border-slate-800 bg-slate-900/85 p-5 space-y-3"
      >
        <div className="text-sm font-semibold text-white">{section.heading}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {fieldItems.map((field, i) => (
            <div
              key={i}
              className="rounded-lg border border-slate-700/80 bg-slate-950/80 px-3 py-2.5 text-xs text-slate-400"
            >
              {field}
            </div>
          ))}
        </div>
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950">
            <Sparkles className="h-3.5 w-3.5" />
            {buttonLabel}
          </span>
        </div>
      </div>
    );
  }

  if (type === "terminal") {
    return (
      <div
        key={index}
        className="rounded-xl border border-emerald-500/25 bg-slate-950 p-4 font-mono text-xs space-y-2"
      >
        <div className="flex items-center gap-2 text-emerald-400 border-b border-slate-800 pb-2">
          <TerminalIcon className="h-3.5 w-3.5" />
          <span>$ {section.heading}</span>
        </div>
        <div className="space-y-1.5 pt-1">
          {items.map((line, i) => {
            const isFail = line.toLowerCase().includes("fail") || line.toLowerCase().includes("error");
            const isOk = line.toLowerCase().startsWith("ok");
            return (
              <div
                key={i}
                className={
                  isFail
                    ? "text-rose-300"
                    : isOk
                    ? "text-emerald-300"
                    : "text-slate-300"
                }
              >
                {line}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Default: "cards" (or fallback)
  return (
    <div key={index} className="space-y-2.5">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        {section.heading}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {items.map((item, i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 text-xs sm:text-sm text-slate-200 shadow-sm"
          >
            <div className="mb-2 h-1.5 w-8 rounded-full bg-sky-500/60" />
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

export function WireframePreview({ report }) {
  const [cardImageFailed, setCardImageFailed] = useState(false);
  const sections = report?.wireframe || [];
  const preview = report?.preview;
  useEffect(() => setCardImageFailed(false), [preview?.card]);
  const isTerminalApp = report?.app_kind === "api_or_cli";
  const sidebarSection = sections.find(
    (s) => (s.section_type || "").toLowerCase() === "sidebar"
  );
  const topNav = sections.find(
    (s) => (s.section_type || "").toLowerCase() === "navbar"
  );
  const bodySections = sections.filter(
    (s) =>
      (s.section_type || "").toLowerCase() !== "sidebar" &&
      (s.section_type || "").toLowerCase() !== "navbar"
  );

  const slug = (report?.project_name || "app")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");

  return (
    <div className="space-y-4">
      {preview && (
        <section className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-2 sm:p-5">
          <div className="flex flex-col justify-center">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Globe className="h-4 w-4 text-sky-300" />
              Try the real project
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              These links open the project outside GitXRay. Repository code is never run inside this page.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {preview.homepage && (
                <a
                  href={preview.homepage}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                >
                  Open project website
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <a
                href={preview.stackblitz}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 hover:border-sky-400/50"
              >
                Try in StackBlitz
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              {report.repo_url && (
                <a
                  href={report.repo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 hover:border-sky-400/50"
                >
                  View on GitHub
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
          {preview.card && !cardImageFailed ? (
            <a
              href={report.repo_url || preview.card}
              target="_blank"
              rel="noreferrer"
              className="group relative min-h-36 overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
            >
              <img
                src={preview.card}
                alt={`${report.project_name} GitHub preview card`}
                onError={() => setCardImageFailed(true)}
                className="h-full min-h-36 w-full object-cover transition group-hover:scale-[1.02]"
              />
              <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-md bg-slate-950/85 px-2 py-1 text-[11px] text-slate-200">
                <ImageIcon className="h-3 w-3 text-sky-300" />
                GitHub social preview
              </span>
            </a>
          ) : (
            <div className="flex min-h-36 items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/60 text-xs text-slate-500">
              Preview image unavailable
            </div>
          )}
        </section>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>
            Safe Visual Mockup — reconstructed from project files without running external code.
          </span>
        </div>
        <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
          {isTerminalApp ? "CLI / Terminal View" : "Browser Preview"}
        </span>
      </div>

      {/* Browser or Terminal Frame */}
      <div className="overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-950 shadow-2xl">
        {/* Window Chrome */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 bg-slate-900 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-rose-500/80" />
            <span className="h-3 w-3 rounded-full bg-amber-400/80" />
            <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
          </div>

          {isTerminalApp ? (
            <div className="flex items-center gap-1.5 font-mono text-xs text-slate-300">
              <TerminalIcon className="h-3.5 w-3.5 text-emerald-400" />
              <span>{slug} — bash</span>
            </div>
          ) : (
            <div className="flex max-w-md flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-1 text-xs text-slate-400">
              <Lock className="h-3 w-3 text-emerald-400" />
              <span className="truncate">https://{slug}.app</span>
            </div>
          )}

          <div className="w-12" />
        </div>

        {/* Rendered Mockup Body */}
        <div className="p-4 sm:p-6 space-y-4 bg-gradient-to-b from-slate-950 to-slate-900/60">
          {topNav && renderSectionBlock(topNav, "nav")}

          {sidebarSection ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <aside className="md:col-span-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  {sidebarSection.heading}
                </div>
                {(sidebarSection.items || []).map((item, i) => (
                  <div
                    key={i}
                    className={`rounded-lg px-3 py-2 text-xs font-medium ${
                      i === 0
                        ? "bg-sky-500/15 text-sky-300 border border-sky-400/30"
                        : "text-slate-300 bg-slate-950/60"
                    }`}
                  >
                    {item}
                  </div>
                ))}
              </aside>
              <div className="md:col-span-9 space-y-4">
                {bodySections.map((sec, idx) => renderSectionBlock(sec, idx))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {bodySections.map((sec, idx) => renderSectionBlock(sec, idx))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
