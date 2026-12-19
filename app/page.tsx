"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Bot from "@/components/Bot";
import Nav from "@/components/Nav";

const INTRO =
  "Hi, I'm Xray. I read GitHub projects so you don't have to. Ask me something.";
const QA: [string, string][] = [
  [
    "What is GitXRay?",
    "Give me a GitHub link and I'll explain the project in plain English, map its folders and answer your questions about the code.",
  ],
  [
    "Is it free?",
    "Yes. GitXRay runs on free tiers, so there is nothing to pay for.",
  ],
  ["Which repos work?", "Any public GitHub repository. I can't read private ones."],
  [
    "How do I start?",
    "Press Try GitXRay, paste a link, and give me a few seconds to scan it.",
  ],
];
const QUIPS = [
  "Careful, I can see your commit messages.",
  "Beep. That tickled.",
  "I have read more READMEs than anyone should.",
  "Try me with a repo you can't make sense of.",
];
const FEATURES = [
  [
    "A plain-English explanation",
    "Purpose, tech stack, how it works and how to run it, written for a student or an interviewer.",
  ],
  [
    "A map of the files",
    "Explore a collapsible tree with file counts, colour-coded types and a language breakdown.",
  ],
  [
    "An assistant that has read the code",
    "Ask about a file, a function or a setup step. Click any file in the map and Xray explains it.",
  ],
  [
    "A preview of the project",
    "See the live site if there is one, open web projects in StackBlitz, or view a repository card.",
  ],
];
const STEPS = [
  ["Paste a link", "Any public GitHub repository."],
  ["Wait a moment", "GitXRay fetches the files and reads the important ones."],
  ["Explore", "Read the explanation, browse the map and chat with Xray."],
];

function HeroBot() {
  const [text, setText] = useState(INTRO);
  const [talking, setTalking] = useState(false);
  const [wave, setWave] = useState(true);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const waveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const initialWave = setTimeout(() => setWave(false), 2600);
    return () => {
      clearTimeout(initialWave);
      if (timer.current) clearInterval(timer.current);
      if (waveTimer.current) clearTimeout(waveTimer.current);
    };
  }, []);

  function say(message: string) {
    if (timer.current) clearInterval(timer.current);
    setTalking(true);
    setText("");
    let index = 0;
    timer.current = setInterval(() => {
      index += 1;
      setText(message.slice(0, index));
      if (index >= message.length && timer.current) {
        clearInterval(timer.current);
        timer.current = null;
        setTalking(false);
      }
    }, 18);
  }

  function poke() {
    setWave(true);
    if (waveTimer.current) clearTimeout(waveTimer.current);
    waveTimer.current = setTimeout(() => setWave(false), 1200);
    say(QUIPS[Math.floor(Math.random() * QUIPS.length)]);
  }

  return (
    <div className="herobot">
      <div className="speech" aria-live="polite">
        {text}
        {talking && <span className="caret" />}
      </div>
      <button
        className="botbtn"
        type="button"
        onClick={poke}
        aria-label="Poke Xray"
      >
        <Bot size={230} mood={talking ? "talking" : "idle"} wave={wave} />
      </button>
      <div className="chips">
        {QA.map(([question, answer]) => (
          <button key={question} type="button" onClick={() => say(answer)}>
            {question}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <>
      <Nav />
      <main>
        <section className="container hero2">
          <div>
            <h1>See inside any GitHub project in minutes.</h1>
            <p className="lead">
              Paste a repository link. GitXRay explains what the project does
              in plain English, maps its folders, shows a preview and lets you
              ask questions to a built-in assistant.
            </p>
            <div className="cta">
              <Link href="/try" className="btn">
                Try GitXRay
              </Link>
              <a href="#how" className="textlink">
                See how it works
              </a>
            </div>
          </div>
          <HeroBot />
        </section>

        <section className="container band" id="features">
          <h2>What you get from one link</h2>
          <div className="featurelist">
            {FEATURES.map(([title, detail]) => (
              <article key={title}>
                <h3>{title}</h3>
                <p>{detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="container band" id="how">
          <h2>How it works</h2>
          <ol className="howsteps">
            {STEPS.map(([title, detail], index) => (
              <li key={title}>
                <span className="num">{index + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="cta">
            <Link href="/try" className="btn">
              Try GitXRay
            </Link>
          </div>
        </section>
      </main>
      <footer className="footer container">
        GitXRay, a college project built on free tiers: Next.js, GitHub and
        Gemini.
      </footer>
    </>
  );
}
