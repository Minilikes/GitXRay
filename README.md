# GitXRay

GitXRay introduces the project on `/`, then `/try` turns a public GitHub
repository link into a plain-English explanation, visual file map, language
breakdown, preview and AI assistant that can answer questions about individual
files.

## Run locally

Requires Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY; optionally set GEMINI_MODEL and GITHUB_TOKEN.
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), then choose **Try
GitXRay**. Get a Gemini API key from
[Google AI Studio](https://aistudio.google.com/apikey). The app only analyzes
public repositories; a GitHub token raises the unauthenticated API rate limit.

## Deploy

Import the repository into Vercel and set `GEMINI_API_KEY`. Optionally set
`GEMINI_MODEL` to a model available to your Gemini API key and `GITHUB_TOKEN`
for a higher GitHub API rate limit. Model availability and free-tier limits can
change, so check the model in your Google AI Studio account.

## How it works

- `/api/analyze` fetches repository metadata, up to 1,200 visible paths, the
  README, language totals and a few key files, then asks Gemini for an
  explanation. Results are cached in memory per repository and explanation
  style; the cache clears when the server restarts.
- `/api/chat` sends the recent conversation, README and file paths to Gemini.
  When a question includes a repository path, that file is fetched on demand.
- Preview websites run in a sandboxed iframe; StackBlitz and GitHub previews
  open separately. GitXRay does not execute repository code in its own page.

The original FastAPI/Vite implementation remains in `backend/` and `frontend/`.
The root Next.js app is the primary one-codebase setup.
