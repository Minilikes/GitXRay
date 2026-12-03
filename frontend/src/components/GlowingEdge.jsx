import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath } from "@xyflow/react";

export function GlowingEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 18,
  });

  const filterId = `glow-${id}`;

  return (
    <>
      <defs>
        <filter id={filterId} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Soft outer glow track */}
      <BaseEdge
        id={`${id}-glow`}
        path={edgePath}
        style={{ stroke: "#0ea5e9", strokeWidth: 5, opacity: 0.14 }}
      />

      {/* Crisp main wire */}
      <BaseEdge
        id={id}
        path={edgePath}
        style={{ stroke: "#38bdf8", strokeWidth: 2, opacity: 0.55 }}
      />

      {/* Moving glowing data packet */}
      <circle r="4.5" fill="#bae6fd" filter={`url(#${filterId})`}>
        <animateMotion dur="2.4s" repeatCount="indefinite" path={edgePath} />
      </circle>

      {data?.label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "none",
            }}
            className="nodrag nopan rounded-full border border-sky-400/35 bg-slate-950/90 px-2.5 py-0.5 text-[11px] font-medium text-sky-200 shadow-lg shadow-sky-950/50 backdrop-blur"
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
