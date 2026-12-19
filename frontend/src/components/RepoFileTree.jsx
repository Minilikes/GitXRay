import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  FileCode2,
  Folder,
  FolderTree,
  Loader2,
} from "lucide-react";

function buildTree(files) {
  const root = { name: "", path: "", type: "tree", children: {} };

  for (const file of files) {
    const parts = file.path.split("/");
    let node = root;
    parts.forEach((part, index) => {
      const path = parts.slice(0, index + 1).join("/");
      const isLast = index === parts.length - 1;
      node.children[part] ??= {
        name: part,
        path,
        type: isLast ? file.type : "tree",
        children: {},
      };
      node = node.children[part];
      if (isLast && file.type === "tree") node.type = "tree";
    });
  }

  return root;
}

function sortedChildren(node) {
  return Object.values(node.children).sort((a, b) => {
    if (a.type !== b.type) return a.type === "tree" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

function fileIconColor(filename) {
  const extension = filename.split(".").pop()?.toLowerCase();
  if (["md", "rst", "txt"].includes(extension)) return "text-emerald-300";
  if (["json", "yaml", "yml", "toml"].includes(extension)) return "text-amber-300";
  if (["css", "scss", "html"].includes(extension)) return "text-violet-300";
  if (["py", "go", "rs", "java"].includes(extension)) return "text-orange-300";
  return "text-sky-300";
}

function TreeNode({ node, depth, expanded, onToggle, selectedPath, onSelect }) {
  const isFolder = node.type === "tree";
  const isOpen = expanded.has(node.path);

  return (
    <>
      <button
        type="button"
        onClick={() => (isFolder ? onToggle(node.path) : onSelect(node.path))}
        className={`flex w-full items-center gap-2 rounded-lg py-1.5 pr-2 text-left text-xs transition ${
          selectedPath === node.path
            ? "bg-sky-500/15 text-sky-200"
            : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
        }`}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
        aria-expanded={isFolder ? isOpen : undefined}
      >
        {isFolder ? (
          isOpen ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          )
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        {isFolder ? (
          <Folder className="h-3.5 w-3.5 shrink-0 text-amber-300" />
        ) : (
          <FileCode2
            className={`h-3.5 w-3.5 shrink-0 ${fileIconColor(node.name)}`}
          />
        )}
        <span className="truncate">{node.name}</span>
      </button>
      {isFolder &&
        isOpen &&
        sortedChildren(node).map((child) => (
          <TreeNode
            key={child.path}
            node={child}
            depth={depth + 1}
            expanded={expanded}
            onToggle={onToggle}
            selectedPath={selectedPath}
            onSelect={onSelect}
          />
        ))}
    </>
  );
}

export function RepoFileTree({ report, apiBaseUrl, onSelectFile }) {
  const files = report?.file_tree || [];
  const tree = useMemo(() => buildTree(files), [files]);
  const topLevelFolders = useMemo(
    () =>
      new Set(
        sortedChildren(tree)
          .filter((node) => node.type === "tree")
          .map((node) => node.path)
      ),
    [tree]
  );
  const [expanded, setExpanded] = useState(topLevelFolders);
  const [selectedPath, setSelectedPath] = useState("");
  const [explanation, setExplanation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const activeRequest = useRef(null);

  useEffect(() => {
    activeRequest.current?.abort();
    setExpanded(topLevelFolders);
    setSelectedPath("");
    setExplanation("");
    setError("");
  }, [report, topLevelFolders]);

  useEffect(
    () => () => activeRequest.current?.abort(),
    []
  );

  function toggleFolder(path) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  async function selectFile(path) {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setSelectedPath(path);
    setExplanation("");
    setError("");
    onSelectFile?.(path);
    setLoading(true);

    try {
      const response = await fetch(`${apiBaseUrl}/api/file/explain`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo_url: report.repo_url, path }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.detail || `Could not explain file (HTTP ${response.status})`);
      }
      setExplanation(data.explanation);
    } catch (requestError) {
      if (requestError.name !== "AbortError") {
        setError(requestError.message || "Could not explain this file.");
      }
    } finally {
      if (activeRequest.current === controller) setLoading(false);
    }
  }

  if (!files.length || !report?.repo_url) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center">
        <FolderTree className="mx-auto h-8 w-8 text-sky-300" />
        <h3 className="mt-3 font-semibold text-white">Repository tree appears here</h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
          Analyze a public GitHub repository to browse its files and get a plain-English explanation for any file.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-12">
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 xl:col-span-7">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <FolderTree className="h-4 w-4 text-sky-300" />
            {report.project_name} files
          </div>
          <span className="text-[11px] text-slate-400">
            {files.filter((file) => file.type === "blob").length} files
          </span>
        </div>
        <div className="max-h-[620px] overflow-auto p-2">
          {sortedChildren(tree).map((node) => (
            <TreeNode
              key={node.path}
              node={node}
              depth={0}
              expanded={expanded}
              onToggle={toggleFolder}
              selectedPath={selectedPath}
              onSelect={selectFile}
            />
          ))}
        </div>
        {report.tree_truncated && (
          <p className="border-t border-slate-800 px-4 py-2 text-xs text-amber-200">
            Showing the first 1,200 repository paths to keep the tree responsive.
          </p>
        )}
      </section>

      <section className="min-h-56 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 xl:col-span-5">
        {selectedPath ? (
          <>
            <div className="break-all font-mono text-xs text-sky-200">{selectedPath}</div>
            <h3 className="mt-4 text-sm font-semibold text-white">What this file does</h3>
            {loading ? (
              <div className="mt-3 flex items-center gap-2 text-sm text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-sky-300" />
                Reading and explaining the file...
              </div>
            ) : error ? (
              <div className="mt-3 flex items-start gap-2 text-sm text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                {error}
              </div>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{explanation}</p>
            )}
            <p className="mt-5 border-t border-slate-800 pt-3 text-xs text-slate-500">
              Ask the Tour Guide about this file to explore it in more detail.
            </p>
          </>
        ) : (
          <div className="flex h-full min-h-48 flex-col items-center justify-center text-center">
            <FileCode2 className="h-7 w-7 text-slate-500" />
            <p className="mt-3 text-sm text-slate-400">Select a file to see its explanation.</p>
          </div>
        )}
      </section>
    </div>
  );
}
