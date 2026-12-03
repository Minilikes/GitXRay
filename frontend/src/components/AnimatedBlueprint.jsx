import { useEffect, useMemo, useState } from "react";
import {
  Background,
  Controls,
  ReactFlow,
  useEdgesState,
  useNodesState,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ArrowRight, Info, MousePointerClick, X } from "lucide-react";

import { BlueprintNodeCard } from "./BlueprintNodeCard.jsx";
import { GlowingEdge } from "./GlowingEdge.jsx";

const nodeTypes = {
  blueprintNode: BlueprintNodeCard,
};

const edgeTypes = {
  glowing: GlowingEdge,
};

function buildGraphFromReport(report) {
  const rawNodes = report?.nodes || [];
  const rawEdges = report?.edges || [];

  const nodes = rawNodes.map((node, index) => {
    const col = Math.floor(index / 2);
    const isEven = index % 2 === 0;
    const x = index === 0 ? 40 : 40 + index * 270;
    const y = index === 0 ? 150 : isEven ? 70 : 240 + (col % 2) * 20;

    return {
      id: node.id,
      type: "blueprintNode",
      position: { x, y },
      data: {
        title: node.title,
        role: node.role,
        plain_english: node.plain_english,
      },
    };
  });

  const validIds = new Set(rawNodes.map((n) => n.id));
  const edges = rawEdges
    .filter((edge) => validIds.has(edge.source) && validIds.has(edge.target))
    .map((edge, index) => ({
      id: `edge-${edge.source}-${edge.target}-${index}`,
      source: edge.source,
      target: edge.target,
      type: "glowing",
      data: { label: edge.data_label },
    }));

  return { nodes, edges };
}

export function AnimatedBlueprint({ report }) {
  const initialGraph = useMemo(() => buildGraphFromReport(report), [report]);
  const [nodes, setNodes, onNodesChange] = useNodesState(initialGraph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialGraph.edges);
  const [selectedNodeId, setSelectedNodeId] = useState(
    report?.nodes?.[0]?.id || null
  );

  useEffect(() => {
    const next = buildGraphFromReport(report);
    setNodes(next.nodes);
    setEdges(next.edges);
    setSelectedNodeId(report?.nodes?.[0]?.id || null);
  }, [report, setNodes, setEdges]);

  const selectedNode = useMemo(
    () => (report?.nodes || []).find((n) => n.id === selectedNodeId) || null,
    [report, selectedNodeId]
  );

  const nodeConnections = useMemo(() => {
    if (!selectedNode) return { incoming: [], outgoing: [] };
    const nodeMap = new Map((report?.nodes || []).map((n) => [n.id, n.title]));
    const incoming = (report?.edges || [])
      .filter((e) => e.target === selectedNode.id)
      .map((e) => ({
        from: nodeMap.get(e.source) || e.source,
        label: e.data_label,
      }));
    const outgoing = (report?.edges || [])
      .filter((e) => e.source === selectedNode.id)
      .map((e) => ({
        to: nodeMap.get(e.target) || e.target,
        label: e.data_label,
      }));
    return { incoming, outgoing };
  }, [report, selectedNode]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Interactive Canvas */}
      <div className="xl:col-span-8 relative h-[480px] sm:h-[540px] rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shadow-2xl">
        <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2 rounded-full border border-sky-400/25 bg-slate-900/85 px-3 py-1.5 text-xs text-slate-300 backdrop-blur">
          <MousePointerClick className="h-3.5 w-3.5 text-sky-400" />
          Drag nodes, zoom around, or click any box to read its plain-English job
        </div>

        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={(_, node) => setSelectedNodeId(node.id)}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          fitViewOptions={{ padding: 0.28 }}
          minZoom={0.4}
          maxZoom={1.6}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#1e293b" gap={22} size={1.2} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* Node Inspector Card */}
      <div className="xl:col-span-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-6 flex flex-col justify-between">
        {selectedNode ? (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-full border border-sky-400/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sky-300">
                  {selectedNode.role}
                </span>
                <h3 className="mt-2 text-xl font-bold text-white">
                  {selectedNode.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNodeId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                aria-label="Clear selected node"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-1.5">
                What this part does
              </div>
              <p className="text-sm sm:text-base leading-relaxed text-slate-200">
                {selectedNode.plain_english}
              </p>
            </div>

            <div className="space-y-3">
              {nodeConnections.incoming.length > 0 && (
                <div>
                  <div className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-1.5">
                    Receives from
                  </div>
                  <div className="space-y-1.5">
                    {nodeConnections.incoming.map((conn, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-xs text-slate-300"
                      >
                        <span className="font-semibold text-white">{conn.from}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                        <span className="text-sky-200">{conn.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {nodeConnections.outgoing.length > 0 && (
                <div>
                  <div className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-1.5">
                    Sends forward
                  </div>
                  <div className="space-y-1.5">
                    {nodeConnections.outgoing.map((conn, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 rounded-lg border border-slate-800/80 bg-slate-950/50 px-3 py-2 text-xs text-slate-300"
                      >
                        <span className="text-sky-200">{conn.label}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                        <span className="font-semibold text-white">{conn.to}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-center py-12">
            <div className="mb-3 rounded-2xl border border-slate-800 bg-slate-950 p-3 text-sky-400">
              <Info className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-white">
              Select a piece of the map
            </h3>
            <p className="mt-1.5 max-w-xs text-sm text-slate-400">
              Click any glowing box on the canvas to see what it does in everyday English.
            </p>
          </div>
        )}

        {/* Quick node switcher pills */}
        <div className="mt-6 border-t border-slate-800 pt-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">
            Jump to component
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(report?.nodes || []).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setSelectedNodeId(n.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  selectedNodeId === n.id
                    ? "bg-sky-500 text-slate-950"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {n.title}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
