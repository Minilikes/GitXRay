"use client";

import { useEffect, useState } from "react";
import Bot from "./Bot";

const STEPS = [
  "Fetching the repository",
  "Mapping every file and folder",
  "Reading the key files",
  "Writing your explanation",
];
const ROWS = [0, 1, 2, 2, 1, 2, 2, 2, 1, 0, 1, 2];

export default function Loader({ repo }: { repo: string }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setActive((current) => Math.min(current + 1, STEPS.length - 1)),
      2400
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="loader" aria-live="polite" aria-busy="true">
      <div className="scanbox" aria-hidden="true">
        {ROWS.map((indent, index) => (
          <div
            key={index}
            className="skel"
            style={{
              marginLeft: indent * 22,
              width: `${40 + ((index * 37) % 45)}%`,
            }}
          />
        ))}
        <div className="beam" />
      </div>
      <div className="loadside">
        <Bot size={120} mood="thinking" />
        <h2>Scanning {repo}</h2>
        <ul className="steps">
          {STEPS.map((step, index) => (
            <li
              key={step}
              className={
                index < active ? "done" : index === active ? "now" : ""
              }
            >
              <span className="tick">{index < active ? "✓" : ""}</span>
              {step}
            </li>
          ))}
        </ul>
        <p className="hint">Large repositories can take up to 20 seconds.</p>
      </div>
    </section>
  );
}
