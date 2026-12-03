import asyncio
import os
import re
from typing import Iterable

import httpx
from fastapi import HTTPException

IGNORE_DIRS = (
    "node_modules/",
    "dist/",
    "build/",
    ".git/",
    "venv/",
    ".venv/",
    "__pycache__/",
    "vendor/",
    "coverage/",
    ".next/",
    ".nuxt/",
    "target/",
)

IGNORE_FILENAMES = {
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "poetry.lock",
    "cargo.lock",
    "composer.lock",
    "gemfile.lock",
    ".ds_store",
}

IGNORE_EXTENSIONS = (
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".webp",
    ".svg",
    ".ico",
    ".pdf",
    ".zip",
    ".tar",
    ".gz",
    ".woff",
    ".woff2",
    ".ttf",
    ".eot",
    ".mp4",
    ".mp3",
    ".wav",
    ".map",
    ".lock",
    ".pyc",
    ".exe",
    ".dll",
    ".so",
    ".dylib",
    ".min.js",
    ".min.css",
)

TIER_0_README = {
    "readme.md",
    "readme.rst",
    "readme.txt",
    "readme",
}

TIER_1_NAMES = {
    "package.json",
    "requirements.txt",
    "pyproject.toml",
    "cargo.toml",
    "go.mod",
    "dockerfile",
    "docker-compose.yml",
    "docker-compose.yaml",
}

TIER_2_BASENAMES = {
    "main.py",
    "app.py",
    "server.py",
    "cli.py",
    "wsgi.py",
    "asgi.py",
    "server.js",
    "server.ts",
    "index.js",
    "index.ts",
    "app.js",
    "app.ts",
    "app.jsx",
    "app.tsx",
    "main.jsx",
    "main.tsx",
    "main.go",
    "main.rs",
    "lib.rs",
    "index.html",
}

TIER_3_KEYWORDS = (
    "route",
    "router",
    "schema",
    "model",
    "api",
    "controller",
    "service",
    "handler",
    "endpoint",
    "store",
    "page.",
    "layout.",
    "config",
    "cli",
)

CODE_EXTENSIONS = (
    ".py",
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
    ".go",
    ".rs",
    ".rb",
    ".java",
    ".cs",
    ".php",
    ".swift",
    ".kt",
    ".vue",
    ".svelte",
    ".md",
    ".json",
    ".toml",
    ".yaml",
    ".yml",
)

MAX_FILES = 14
MAX_CHARS_PER_FILE = 4000
MAX_DIGEST_CHARS = 55000


def parse_github_repo(repo_url: str) -> tuple[str, str]:
    """Extract (owner, repo) from a GitHub repository URL."""
    cleaned = repo_url.strip()
    match = re.search(
        r"(?:https?://)?(?:www\.)?github\.com/([^/\s]+)/([^/\s#?]+)",
        cleaned,
        re.IGNORECASE,
    )
    if not match:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid GitHub repository URL (e.g., https://github.com/owner/repo).",
        )
    owner = match.group(1)
    repo = re.sub(r"\.git$", "", match.group(2), flags=re.IGNORECASE)
    if not owner or not repo:
        raise HTTPException(status_code=400, detail="Invalid GitHub repository URL.")
    return owner, repo


def _is_ignored(path: str) -> bool:
    lower = path.lower()
    if any(lower.startswith(d) or f"/{d}" in lower for d in IGNORE_DIRS):
        return True
    basename = lower.rsplit("/", 1)[-1]
    if basename in IGNORE_FILENAMES:
        return True
    if any(lower.endswith(ext) for ext in IGNORE_EXTENSIONS):
        return True
    return False


def _score_path(path: str) -> tuple[int, int, str]:
    """Lower tuple sorts first (higher priority)."""
    lower = path.lower()
    basename = lower.rsplit("/", 1)[-1]
    depth = lower.count("/")

    if basename in TIER_0_README:
        return (0, depth, lower)
    if basename in TIER_1_NAMES:
        return (1, depth, lower)
    if basename in TIER_2_BASENAMES:
        return (2, depth, lower)
    if any(kw in lower for kw in TIER_3_KEYWORDS) and lower.endswith(CODE_EXTENSIONS):
        return (3, depth, lower)
    if lower.endswith(CODE_EXTENSIONS) and "test" not in lower and "spec" not in lower:
        return (4, depth, lower)
    return (5, depth, lower)


def select_high_signal_files(tree: Iterable[dict], max_files: int = MAX_FILES) -> list[str]:
    """Pick up to max_files high-signal files from a GitHub git tree payload."""
    blobs = [
        item["path"]
        for item in tree
        if item.get("type") == "blob"
        and item.get("path")
        and not _is_ignored(item["path"])
    ]
    ranked = sorted(blobs, key=_score_path)
    # Keep tier 0-4 first; only fall back to tier 5 if repo has very few matching files
    preferred = [p for p in ranked if _score_path(p)[0] <= 4]
    selected = preferred[:max_files]
    if len(selected) < min(6, len(ranked)):
        extras = [p for p in ranked if p not in selected]
        selected.extend(extras[: max_files - len(selected)])
    return selected


def _build_github_headers() -> dict[str, str]:
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "GitXRay/1.0",
    }
    token = os.getenv("GITHUB_TOKEN", "").strip()
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def _raise_for_github_status(resp: httpx.Response, owner: str, repo: str) -> None:
    if resp.status_code == 404:
        raise HTTPException(
            status_code=404,
            detail=f"Repository '{owner}/{repo}' was not found or is private.",
        )
    if resp.status_code in (403, 429):
        remaining = resp.headers.get("X-RateLimit-Remaining")
        if remaining == "0" or resp.status_code == 429:
            raise HTTPException(
                status_code=429,
                detail="GitHub API rate limit reached. Add a GITHUB_TOKEN in backend/.env for 5,000 requests/hour.",
            )
        raise HTTPException(
            status_code=403,
            detail="GitHub denied access to this repository.",
        )
    if resp.status_code >= 400:
        raise HTTPException(
            status_code=502,
            detail=f"GitHub API returned unexpected status {resp.status_code}.",
        )


async def fetch_repo_digest(repo_url: str) -> str:
    """Fetch repository metadata, tree, and up to ~14 high-signal files into a compact text digest."""
    owner, repo = parse_github_repo(repo_url)
    headers = _build_github_headers()

    async with httpx.AsyncClient(headers=headers, timeout=20.0, follow_redirects=True) as http:
        meta_resp = await http.get(f"https://api.github.com/repos/{owner}/{repo}")
        _raise_for_github_status(meta_resp, owner, repo)
        meta = meta_resp.json()

        branch = meta.get("default_branch", "main")
        tree_resp = await http.get(
            f"https://api.github.com/repos/{owner}/{repo}/git/trees/{branch}?recursive=1"
        )
        _raise_for_github_status(tree_resp, owner, repo)
        tree_data = tree_resp.json()
        tree = tree_data.get("tree", [])

        candidates = select_high_signal_files(tree)
        if not candidates:
            raise HTTPException(
                status_code=422,
                detail=f"No readable source or documentation files found in '{owner}/{repo}'.",
            )

        sample_tree = [
            item["path"]
            for item in tree[:80]
            if item.get("type") == "blob" and not _is_ignored(item["path"])
        ]

        header_block = (
            f"Repository: {owner}/{repo}\n"
            f"Default Branch: {branch}\n"
            f"Primary Language: {meta.get('language') or 'Unknown'}\n"
            f"Stars: {meta.get('stargazers_count', 0)}\n"
            f"Description: {meta.get('description') or 'No description provided.'}\n"
            f"Sample Repo Paths:\n" + "\n".join(f"- {p}" for p in sample_tree[:35]) + "\n"
            f"Selected High-Signal Files:\n" + "\n".join(f"- {p}" for p in candidates)
        )

        async def fetch_raw(path: str) -> tuple[str, str | None]:
            raw_url = f"https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}"
            try:
                raw_resp = await http.get(raw_url)
                if raw_resp.status_code == 200:
                    return path, raw_resp.text[:MAX_CHARS_PER_FILE]
            except httpx.HTTPError:
                return path, None
            return path, None

        results = await asyncio.gather(*(fetch_raw(path) for path in candidates))

        chunks = [header_block]
        for path, text in results:
            if text:
                chunks.append(f"\n--- FILE: {path} ---\n{text}")

        return "\n".join(chunks)[:MAX_DIGEST_CHARS]
