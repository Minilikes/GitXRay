# GitXRay

GitXRay turns any public GitHub repository link into an interactive, plain-English visual story so anyone can understand how a project works without reading code.

## Features

1. **Plain-English Summary** — Explains what the project does, what problem it solves, and how it works step by step in everyday words.
2. **Animated Blueprint** — Interactive `@xyflow/react` node canvas with glowing animated data packets showing how information moves through the app. Click any node to inspect its role.
3. **App Preview Mockup** — Safe browser or terminal wireframe reconstructed from the project's real screens, forms, cards, and commands without running external code.
4. **AI Tour Guide** — Built-in chatbot docked to the right with starter questions and jargon-free answers grounded in the analyzed repository.

## Project Structure

```text
GitXRay/
├── backend/
│   ├── main.py            # FastAPI routes: /api/health, /api/demos, /api/analyze, /api/chat
│   ├── github_loader.py   # Fetches repo tree & picks ~14 high-signal files
│   ├── schemas.py         # Pydantic models for GitXRayReport & API requests
│   ├── demo_data.py       # 3 pre-loaded demo stories
│   ├── test_backend.py    # Backend unit & endpoint tests
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── data/demoReports.js
│       └── components/
│           ├── SummaryCard.jsx
│           ├── AnimatedBlueprint.jsx
│           ├── GlowingEdge.jsx
│           ├── BlueprintNodeCard.jsx
│           ├── WireframePreview.jsx
│           └── TourGuideChat.jsx
└── render.yaml
```

## Quick Start (Local Development)

### 1. Backend (Python + FastAPI)

Create a virtual environment inside `backend/`, install dependencies, and start Uvicorn:

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY (and optional GITHUB_TOKEN)

uvicorn main:app --reload --port 8000
```

FastAPI interactive docs will be available at `http://localhost:8000/docs`.

### 2. Frontend (React + Vite + Tailwind)

Requires Node.js 18+:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. In local dev, Vite proxies `/api/*` requests directly to `http://localhost:8000`.

## Deployment

- **Backend (Render):** Use the included `render.yaml`, or create a Python Web Service rooted at `backend/` with `uvicorn main:app --host 0.0.0.0 --port $PORT` and set `GEMINI_API_KEY` (+ optional `GITHUB_TOKEN`, `CORS_ORIGINS`).
- **Frontend (Vercel):** Deploy the `frontend/` directory and set `VITE_API_URL` to your Render backend URL.
