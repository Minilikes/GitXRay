"use client";

import { useEffect, useRef } from "react";

export type Mood = "idle" | "thinking" | "talking";

export default function Bot({
  size = 200,
  mood = "idle",
  wave = false,
}: {
  size?: number;
  mood?: Mood;
  wave?: boolean;
}) {
  const ref = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const move = (event: MouseEvent) => {
      const svg = ref.current;
      if (!svg) return;
      const bounds = svg.getBoundingClientRect();
      const dx = event.clientX - (bounds.left + bounds.width / 2);
      const dy = event.clientY - (bounds.top + bounds.height * 0.42);
      const distance = Math.hypot(dx, dy) || 1;
      const amount = Math.min(1, distance / 220);
      svg.querySelectorAll<SVGElement>(".pupil").forEach((pupil) => {
        pupil.style.transform = `translate(${(dx / distance) * 4.5 * amount}px, ${(dy / distance) * 4.5 * amount}px)`;
      });
    };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  return (
    <svg
      ref={ref}
      className={`bot ${mood} ${wave ? "waving" : ""}`}
      width={size}
      height={size * 1.1}
      viewBox="0 0 200 220"
      role="img"
      aria-label="Xray, the GitXRay assistant"
    >
      <ellipse
        className="shadow"
        cx="100"
        cy="212"
        rx="44"
        ry="6"
        fill="#2a1c12"
        opacity=".13"
      />
      <g className="float">
        <line
          x1="100"
          y1="22"
          x2="100"
          y2="46"
          stroke="#bf4a0c"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle className="beacon" cx="100" cy="17" r="7" fill="#e5631a" />
        <rect x="38" y="44" width="124" height="98" rx="38" fill="#e5631a" />
        <rect x="52" y="60" width="96" height="64" rx="26" fill="#2a1c12" />
        <g className="eyes">
          <circle cx="80" cy="90" r="14" fill="#faf4e8" />
          <circle cx="120" cy="90" r="14" fill="#faf4e8" />
          <g className="gaze">
            <circle className="pupil" cx="80" cy="90" r="6.5" fill="#2a1c12" />
            <circle className="pupil" cx="120" cy="90" r="6.5" fill="#2a1c12" />
          </g>
        </g>
        <path
          className="mouth"
          d="M86 110 Q100 119 114 110"
          stroke="#f8d8bb"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="46" cy="96" r="7" fill="#bf4a0c" />
        <circle cx="154" cy="96" r="7" fill="#bf4a0c" />
        <rect x="62" y="148" width="76" height="52" rx="24" fill="#f1a66b" />
        <circle
          cx="100"
          cy="174"
          r="15"
          fill="#faf4e8"
          stroke="#bf4a0c"
          strokeWidth="3"
        />
        <path
          d="M93 167 L107 181 M107 167 L93 181"
          stroke="#bf4a0c"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle className="arm" cx="52" cy="172" r="11" fill="#e5631a" />
        <g className="armR">
          <circle cx="148" cy="172" r="11" fill="#e5631a" />
        </g>
      </g>
    </svg>
  );
}
