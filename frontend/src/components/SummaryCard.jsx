import { ArrowRight, Code2, Globe, Lightbulb, Package, Smartphone, Sparkles, Terminal } from "lucide-react";

const APP_KIND_META = {
  web_app: { label: "Web Application", icon: Globe, badgeClass: "bg-sky-500/15 text-sky-300 border-sky-400/30" },
  mobile_app: { label: "Mobile App", icon: Smartphone, badgeClass: "bg-violet-500/15 text-violet-300 border-violet-400/30" },
  api_or_cli: { label: "API / CLI Tool", icon: Terminal, badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30" },
  library: { label: "Developer Library", icon: Package, badgeClass: "bg-amber-500/15 text-amber-300 border-amber-400/30" },
};

export function SummaryCard({ report, onOpenBlueprint }) {
  const kind = APP_KIND_META[report.app_kind] || APP_KIND_META.web_app;
  const KindIcon = kind.icon;
  const allLanguages = Object.entries(report.languages || {}).sort(
    (a, b) => b[1] - a[1]
  );
  const languages = allLanguages.slice(0, 6);
  const totalLanguageBytes = allLanguages.reduce(
    (sum, [, bytes]) => sum + bytes,
    0
  );

  return (
    <div className="space-y-6">
      {/* Hero Summary Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900/95 to-sky-950/40 p-6 sm:p-8 shadow-xl">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${kind.badgeClass}`}
            >
              <KindIcon className="h-3.5 w-3.5" />
              {kind.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700/80 bg-slate-800/70 px-3 py-1 text-xs text-slate-300">
              <Sparkles className="h-3 w-3 text-sky-400" />
              Plain-English Story
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {report.project_name}
          </h2>
          <p className="text-base sm:text-lg leading-relaxed text-sky-100/90 max-w-3xl">
            {report.one_liner}
          </p>
        </div>
      </div>

      {languages.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
            <Code2 className="h-4 w-4 text-sky-300" />
            Languages in this repository
          </div>
          <div className="space-y-3">
            {languages.map(([language, bytes]) => {
              const share = totalLanguageBytes
                ? (bytes / totalLanguageBytes) * 100
                : 0;
              return (
                <div key={language}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-slate-200">{language}</span>
                    <span className="text-slate-400">{share.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-400"
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Problem Solved + How It Works Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col justify-between">
          <div>
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-400/25 text-amber-300">
              <Lightbulb className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">
              What problem does it solve?
            </h3>
            <p className="text-sm sm:text-base leading-relaxed text-slate-300">
              {report.problem_solved}
            </p>
          </div>

          {onOpenBlueprint && (
            <button
              type="button"
              onClick={onOpenBlueprint}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 py-2.5 text-sm font-medium text-sky-200 transition hover:bg-sky-500/20"
            >
              See how data moves in Animated Blueprint
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="lg:col-span-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            How it works, step by step
          </h3>
          <ol className="space-y-4">
            {report.how_it_works_steps.map((step, index) => (
              <li key={index} className="flex items-start gap-3.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-sky-400/40 bg-sky-500/15 text-xs font-bold text-sky-300">
                  {index + 1}
                </span>
                <p className="text-sm sm:text-base leading-relaxed text-slate-200">
                  {step}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
