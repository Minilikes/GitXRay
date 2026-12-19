import { AppError } from "@/lib/errors";

const headers: HeadersInit = {
  "User-Agent": "GitXRay",
  ...(process.env.GITHUB_TOKEN
    ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
    : {}),
};

export type TreeNode = {
  name: string;
  path: string;
  children?: TreeNode[];
  size?: number;
};

type GitHubTreeEntry = {
  path?: string;
  type: string;
  size?: number;
};

const SKIP =
  /(^|\/)(node_modules|\.git|dist|build|\.next|vendor|__pycache__|\.venv|coverage)(\/|$)|\.(png|jpe?g|gif|svg|ico|woff2?|ttf|mp4|zip|lock|pdf|min\.js)$/i;
const MAX_TREE_FILES = 1200;

function repoApiUrl(owner: string, repo: string) {
  return `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
}

async function checkedJson(response: Response, resource: string) {
  if (response.ok) return response.json();
  if (response.status === 404) {
    throw new AppError(`${resource} was not found or is private.`, 404);
  }
  if (response.status === 403 || response.status === 429) {
    const remaining = response.headers.get("x-ratelimit-remaining");
    if (response.status === 429 || remaining === "0") {
      throw new AppError(
        "GitHub API rate limit reached. Add a GITHUB_TOKEN or try again later.",
        429
      );
    }
    throw new AppError("GitHub denied access to this repository.", 403);
  }
  throw new AppError(`GitHub returned HTTP ${response.status}.`, 502);
}

export function parseRepo(input: string) {
  let url: URL;
  try {
    const normalized = input.trim().startsWith("github.com/")
      ? `https://${input.trim()}`
      : input.trim();
    url = new URL(normalized);
  } catch {
    throw new AppError(
      "Enter a GitHub repository URL, such as https://github.com/owner/repo.",
      400
    );
  }

  if (
    !["github.com", "www.github.com"].includes(url.hostname.toLowerCase()) ||
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  ) {
    throw new AppError(
      "Enter a GitHub repository URL, such as https://github.com/owner/repo.",
      400
    );
  }

  const [owner, rawRepo] = url.pathname.split("/").filter(Boolean);
  const repo = rawRepo?.replace(/\.git$/i, "");
  const validPart = /^[A-Za-z0-9_.-]+$/;
  if (
    !owner ||
    !repo ||
    !validPart.test(owner) ||
    !validPart.test(repo) ||
    owner === "." ||
    owner === ".." ||
    repo === "." ||
    repo === ".."
  ) {
    throw new AppError(
      "Enter a GitHub repository URL, such as https://github.com/owner/repo.",
      400
    );
  }
  return { owner, repo };
}

export async function getRepoData(
  owner: string,
  repo: string,
  verifiedMeta?: Record<string, any>
) {
  const meta = verifiedMeta || (await getRepoMetadata(owner, repo));
  const base = repoApiUrl(owner, repo);
  const branch = String(meta.default_branch || "main");
  const encodedBranch = branch.split("/").map(encodeURIComponent).join("/");
  const [treeResponse, languagesResponse, readmeResponse] = await Promise.all([
    fetch(`${base}/git/trees/${encodedBranch}?recursive=1`, {
      headers,
      next: { revalidate: 300 },
    }),
    fetch(`${base}/languages`, { headers, next: { revalidate: 300 } }),
    fetch(`${base}/readme`, {
      headers: { ...headers, Accept: "application/vnd.github.raw+json" },
      next: { revalidate: 300 },
    }),
  ]);
  const treeData = await checkedJson(treeResponse, "Repository file tree");
  const langs = (await checkedJson(languagesResponse, "Repository languages")) as Record<
    string,
    number
  >;
  const readme = readmeResponse.ok
    ? (await readmeResponse.text()).slice(0, 8000)
    : "";
  const allEntries = (treeData.tree || []) as GitHubTreeEntry[];
  const visible = allEntries.filter(
    (entry) => entry.path && !SKIP.test(entry.path)
  );
  const files = visible.slice(0, MAX_TREE_FILES).map((entry) => ({
    path: entry.path!,
    type: entry.type,
    size: entry.size,
  }));
  return {
    meta,
    files,
    readme,
    langs,
    truncated: Boolean(treeData.truncated) || visible.length > MAX_TREE_FILES,
  };
}

export async function getRepoMetadata(owner: string, repo: string) {
  const meta = await checkedJson(
    await fetch(repoApiUrl(owner, repo), {
      headers,
      cache: "no-store",
    }),
    "Repository"
  );
  if (meta.private) {
    throw new AppError("GitXRay only analyzes public GitHub repositories.", 403);
  }
  return meta;
}

export async function getFile(
  owner: string,
  repo: string,
  branch: string,
  path: string,
  max = 6000,
  repositoryIsPublic = false
) {
  const normalizedPath = path.trim();
  if (
    !normalizedPath ||
    normalizedPath.startsWith("/") ||
    normalizedPath.split("/").some((part) => part === "." || part === "..")
  ) {
    throw new AppError("Choose a valid repository file.", 400);
  }
  if (!repositoryIsPublic) await getRepoMetadata(owner, repo);
  const encodedPath = normalizedPath.split("/").map(encodeURIComponent).join("/");
  const url = `${repoApiUrl(owner, repo)}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`;
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { ...headers, Accept: "application/vnd.github.raw" },
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new AppError("Could not fetch the requested file from GitHub.", 502);
  }
  if (!response.ok) {
    await checkedJson(response, `File '${normalizedPath}'`);
  }
  const reader = response.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let content = "";
  try {
    while (content.length < Math.min(max, 20000)) {
      const { done, value } = await reader.read();
      if (done) {
        content += decoder.decode();
        break;
      }
      content += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  return content.slice(0, Math.min(max, 20000));
}

export function buildTree(
  files: { path: string; type: string; size?: number }[]
): TreeNode {
  const root: TreeNode = { name: "/", path: "", children: [] };
  for (const file of files) {
    let node = root;
    const parts = file.path.split("/");
    parts.forEach((part, index) => {
      node.children ??= [];
      let child = node.children.find((item) => item.name === part);
      if (!child) {
        const isDirectory = index < parts.length - 1 || file.type === "tree";
        child = {
          name: part,
          path: parts.slice(0, index + 1).join("/"),
          ...(isDirectory ? { children: [] } : { size: file.size || 0 }),
        };
        node.children.push(child);
      }
      node = child;
    });
  }

  const sort = (node: TreeNode) => {
    node.children?.sort(
      (left, right) =>
        Number(Boolean(right.children)) - Number(Boolean(left.children)) ||
        left.name.localeCompare(right.name)
    );
    node.children?.forEach(sort);
  };
  sort(root);
  return root;
}

export function pickKeyFiles(paths: string[]) {
  const patterns = [
    /^readme(?:\.[a-z]+)?$/i,
    /^package\.json$/i,
    /^requirements\.txt$/i,
    /^pyproject\.toml$/i,
    /^pom\.xml$/i,
    /^go\.mod$/i,
    /^cargo\.toml$/i,
    /^(src\/)?(index|main|app|server)\.(js|ts|tsx|jsx|py)$/i,
    /^(app|pages)\/(page|index|layout)\.(tsx|jsx|js)$/i,
    /^main\.(py|go|java|c|cpp)$/i,
  ];
  return paths
    .filter((path) => patterns.some((pattern) => pattern.test(path)))
    .slice(0, 5);
}
