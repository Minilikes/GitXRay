"use client";

import { useState } from "react";
import type { TreeNode } from "@/lib/github";

const COLORS: Record<string, string> = {
  ts: "#3178c6",
  tsx: "#3178c6",
  js: "#d4a50f",
  jsx: "#d4a50f",
  py: "#3572a5",
  java: "#d2691e",
  go: "#00add8",
  html: "#e34c26",
  css: "#7c4dff",
  json: "#6a8a3a",
  md: "#7a8791",
  c: "#555599",
  cpp: "#555599",
  rs: "#b7410e",
};

function fileColor(name: string) {
  const extension = name.split(".").pop()?.toLowerCase() || "";
  return COLORS[extension] || "#9aa8b1";
}

function countFiles(node: TreeNode): number {
  return node.children
    ? node.children.reduce((sum, child) => sum + countFiles(child), 0)
    : 1;
}

function Item({
  node,
  depth,
  total,
  onSelect,
}: {
  node: TreeNode;
  depth: number;
  total: number;
  onSelect: (path: string) => void;
}) {
  const [open, setOpen] = useState(depth < 1);
  if (!node.children) {
    return (
      <li>
        <button
          className="row"
          type="button"
          onClick={() => onSelect(node.path)}
          title="Ask the assistant about this file"
        >
          <span className="dot" style={{ background: fileColor(node.name) }} />
          {node.name}
        </button>
      </li>
    );
  }

  const fileCount = countFiles(node);
  return (
    <li>
      <button
        className="row"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span
          className="dot"
          style={{
            background: "var(--accent)",
            borderRadius: open ? "3px 3px 0 0" : 3,
          }}
        />
        <strong>{node.name}/</strong>
        <span className="count">{fileCount}</span>
        <span
          className="bar"
          style={{ width: Math.max(4, (fileCount / total) * 90) }}
        />
      </button>
      {open && (
        <ul>
          {node.children.map((child) => (
            <Item
              key={child.path}
              node={child}
              depth={depth + 1}
              total={total}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function TreeView({
  tree,
  onSelect,
}: {
  tree: TreeNode;
  onSelect: (path: string) => void;
}) {
  const total = Math.max(1, countFiles(tree));
  return (
    <div>
      <p className="hint">
        Folders show how many files they hold. Click a file to ask the assistant
        about it.
      </p>
      <div className="tree">
        <ul>
          {tree.children?.map((child) => (
            <Item
              key={child.path}
              node={child}
              depth={0}
              total={total}
              onSelect={onSelect}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}
