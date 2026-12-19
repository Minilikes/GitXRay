"use client";

import { useState } from "react";

type PreviewData = {
  homepage: string | null;
  stackblitz: string;
  card: string;
};
type Mode = "card" | "site" | "stackblitz";

function safeWebUrl(value: string) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export default function Preview({
  preview,
  url,
}: {
  preview: PreviewData;
  url: string;
}) {
  const homepage = preview.homepage ? safeWebUrl(preview.homepage) : null;
  const [mode, setMode] = useState<Mode>(homepage ? "site" : "card");

  return (
    <div className="preview">
      <div
        className="seg"
        role="group"
        aria-label="Preview type"
        style={{ marginBottom: 12 }}
      >
        {homepage && (
          <button
            type="button"
            aria-pressed={mode === "site"}
            onClick={() => setMode("site")}
          >
            Live site
          </button>
        )}
        <button
          type="button"
          aria-pressed={mode === "stackblitz"}
          onClick={() => setMode("stackblitz")}
        >
          Run in browser
        </button>
        <button
          type="button"
          aria-pressed={mode === "card"}
          onClick={() => setMode("card")}
        >
          Repo card
        </button>
      </div>
      {mode === "site" && homepage && (
        <iframe
          src={homepage}
          title="Live site preview"
          sandbox="allow-scripts allow-forms allow-popups"
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      )}
      {mode === "stackblitz" && (
        <iframe
          src={preview.stackblitz}
          title="StackBlitz preview"
          sandbox="allow-scripts allow-forms allow-popups"
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      )}
      {mode === "card" && (
        <a href={url} target="_blank" rel="noreferrer">
          <img src={preview.card} alt="Repository social preview" />
        </a>
      )}
      <p className="hint" style={{ marginTop: 10 }}>
        Browser previews work best for web projects, and some sites block
        embedding. Backend and ML projects are best shown with the repository
        card.
      </p>
      <p className="hint">
        Previews run in a sandbox. GitXRay does not execute repository code in
        its own page.
      </p>
      <div className="links">
        <a href={url} target="_blank" rel="noreferrer">
          Open on GitHub
        </a>
        {homepage && (
          <a href={homepage} target="_blank" rel="noreferrer">
            Open live site
          </a>
        )}
      </div>
    </div>
  );
}
