import os
from functools import lru_cache

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from demo_data import DEMO_REPORTS
from github_loader import fetch_file_content, fetch_repo_snapshot
from schemas import (
    AnalyzeRequest,
    ChatRequest,
    ChatResponse,
    ExplainFileRequest,
    ExplainFileResponse,
    GitXRayReport,
    GitXRayStory,
    RepoFile,
    RepoPreview,
)

load_dotenv()

app = FastAPI(
    title="GitXRay API",
    description="Turns any public GitHub repository into a plain-English visual story.",
    version="1.0.0",
)

raw_origins = os.getenv("CORS_ORIGINS", "*").strip()
allow_origins = (
    ["*"]
    if raw_origins == "*"
    else [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@lru_cache(maxsize=1)
def get_genai_client():
    """Lazily initialize the Google GenAI client when an API key is configured."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY is not configured on the backend. Add it to backend/.env or use the pre-loaded demo repositories.",
        )
    try:
        from google import genai
    except ImportError as exc:
        raise HTTPException(
            status_code=503,
            detail="google-genai package is not installed. Run: pip install -r requirements.txt",
        ) from exc
    return genai.Client(api_key=api_key)


def _extract_interaction_text(interaction) -> str:
    """Safely extract text output from a google-genai Interactions API response."""
    output_text = getattr(interaction, "output_text", None)
    if output_text:
        return output_text
    outputs = getattr(interaction, "outputs", None)
    if outputs:
        for item in reversed(outputs):
            text = getattr(item, "text", None)
            if text:
                return text
    raise HTTPException(status_code=502, detail="Gemini returned an empty response.")


def _configured_model(purpose: str) -> str:
    return (
        os.getenv(f"GEMINI_{purpose}_MODEL", "").strip()
        or os.getenv("GEMINI_MODEL", "").strip()
        or "gemini-2.5-flash"
    )


@app.get("/api/health")
async def health_check():
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    return {
        "status": "ok",
        "gemini_configured": bool(api_key and api_key != "your_gemini_api_key_here"),
        "github_token_configured": bool(os.getenv("GITHUB_TOKEN", "").strip()),
    }


@app.get("/api/demos")
async def list_demos():
    return {"demos": DEMO_REPORTS}


@app.post("/api/analyze", response_model=GitXRayReport)
async def analyze_repo(payload: AnalyzeRequest):
    snapshot = await fetch_repo_snapshot(payload.url)
    client = get_genai_client()

    try:
        interaction = client.interactions.create(
            model=_configured_model("ANALYSIS"),
            system_instruction=(
                "You translate software repositories into clear, jargon-free visual stories for non-technical readers. "
                "Base every claim strictly on the supplied repository files. "
                "Keep blueprint nodes between 4 and 7 high-level steps with short, friendly titles and everyday descriptions. "
                "Make sure every edge source and target matches an existing node id."
            ),
            input=f"Analyze this repository and follow the provided JSON schema:\n\n{snapshot.digest}",
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": GitXRayStory.model_json_schema(),
            },
        )
        raw_json = _extract_interaction_text(interaction)
        story = GitXRayStory.model_validate_json(raw_json)
        return GitXRayReport.model_validate(
            {
                **story.model_dump(),
                "repo_url": snapshot.repo_url,
                "file_tree": [
                    RepoFile.model_validate(file) for file in snapshot.file_tree
                ],
                "tree_truncated": snapshot.tree_truncated,
                "languages": snapshot.languages,
                "preview": RepoPreview.model_validate(snapshot.preview),
            }
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Failed to analyze repository with Gemini: {exc}",
        ) from exc


@app.post("/api/chat", response_model=ChatResponse)
async def tour_guide(payload: ChatRequest):
    client = get_genai_client()

    history_block = ""
    if payload.history:
        recent = payload.history[-6:]
        lines = [f"{msg.role.capitalize()}: {msg.content}" for msg in recent]
        history_block = "\nRecent conversation:\n" + "\n".join(lines) + "\n"

    try:
        interaction = client.interactions.create(
            model=_configured_model("CHAT"),
            system_instruction=(
                "You are the GitXRay AI Tour Guide. Answer in simple, warm everyday English with zero coding jargon. "
                "Keep answers concise (2-5 sentences or short bullet points). "
                "Only use facts from this project brief and, when provided, the selected file. "
                "If neither source says, be honest about it.\n\n"
                f"Project Brief:\n{payload.guide_context}"
            ),
            input=(
                f"{history_block}"
                + (
                    f"\nSelected file ({payload.file_path}):\n"
                    f"{await fetch_file_content(payload.repo_url, payload.file_path)}\n"
                    if payload.repo_url and payload.file_path
                    else ""
                )
                + f"\nUser question: {payload.question}"
            ),
        )
        return ChatResponse(answer=_extract_interaction_text(interaction).strip())
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"AI Tour Guide failed to reply: {exc}",
        ) from exc


@app.post("/api/file/explain", response_model=ExplainFileResponse)
async def explain_file(payload: ExplainFileRequest):
    content = await fetch_file_content(payload.repo_url, payload.path)
    client = get_genai_client()
    try:
        interaction = client.interactions.create(
            model=_configured_model("ANALYSIS"),
            system_instruction=(
                "Explain the purpose of one source file in one or two plain-English sentences. "
                "Only state what is supported by the file content."
            ),
            input=f"File: {payload.path}\n\nContent:\n{content}",
        )
        return ExplainFileResponse(
            path=payload.path,
            explanation=_extract_interaction_text(interaction).strip(),
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Failed to explain file with Gemini: {exc}",
        ) from exc
