import { Handle, Position } from "@xyflow/react";
import { Cog, Database, Globe, Monitor, Server, Sparkles } from "lucide-react";

const ROLE_STYLES = {
  frontend: {
    label: "User Screen",
    icon: Monitor,
    ring: "border-sky-400/50 bg-sky-950/70",
    badge: "bg-sky-500/20 text-sky-300",
    dot: "bg-sky-400",
  },
  api: {
    label: "Traffic Handler",
    icon: Server,
    ring: "border-indigo-400/50 bg-indigo-950/70",
    badge: "bg-indigo-500/20 text-indigo-300",
    dot: "bg-indigo-400",
  },
  ai: {
    label: "AI Brain",
    icon: Sparkles,
    ring: "border-fuchsia-400/50 bg-fuchsia-950/70",
    badge: "bg-fuchsia-500/20 text-fuchsia-300",
    dot: "bg-fuchsia-400",
  },
  database: {
    label: "Memory / Storage",
    icon: Database,
    ring: "border-emerald-400/50 bg-emerald-950/70",
    badge: "bg-emerald-500/20 text-emerald-300",
    dot: "bg-emerald-400",
  },
  worker: {
    label: "Background Helper",
    icon: Cog,
    ring: "border-amber-400/50 bg-amber-950/70",
    badge: "bg-amber-500/20 text-amber-300",
    dot: "bg-amber-400",
  },
  external: {
    label: "External Service",
    icon: Globe,
    ring: "border-cyan-400/50 bg-cyan-950/70",
    badge: "bg-cyan-500/20 text-cyan-300",
    dot: "bg-cyan-400",
  },
};

export function BlueprintNodeCard({ data, selected }) {
  const roleKey = (data?.role || "api").toLowerCase();
  const style = ROLE_STYLES[roleKey] || ROLE_STYLES.api;
  const Icon = style.icon;

  return (
    <div
      className={`min-w-[200px] max-w-[230px] rounded-2xl border px-4 py-3.5 shadow-xl backdrop-blur-md transition-all ${
        style.ring
      } ${
        selected
          ? "ring-2 ring-sky-400 shadow-sky-500/25 scale-[1.02]"
          : "hover:border-sky-300/70"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-950 !bg-sky-400"
      />

      <div className="flex items-center justify-between gap-2 mb-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${style.badge}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
          {style.label}
        </span>
        <Icon className="h-4 w-4 text-slate-300" />
      </div>

      <div className="text-sm font-semibold text-white leading-snug">
        {data?.title}
      </div>
      <div className="mt-1 text-[11px] text-slate-400">
        Click to inspect role
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-950 !bg-sky-400"
      />
    </div>
  );
}
