from typing import Literal
from pydantic import BaseModel, Field


class RepoFile(BaseModel):
    path: str
    type: Literal["blob", "tree"]


class RepoPreview(BaseModel):
    homepage: str | None = None
    stackblitz: str
    card: str


class BlueprintNode(BaseModel):
    id: str = Field(description="Unique node identifier, e.g. 'browser', 'api', 'db'")
    title: str = Field(description="Short human-friendly title, e.g. 'User Browser'")
    role: str = Field(
        description="Component role such as 'frontend', 'api', 'ai', 'database', 'worker', or 'external'"
    )
    plain_english: str = Field(
        description="1-2 jargon-free sentences shown when the user clicks this node"
    )


class BlueprintEdge(BaseModel):
    source: str = Field(description="Source node id")
    target: str = Field(description="Target node id")
    data_label: str = Field(description="Short everyday action label, e.g. 'Sends login form'")


class WireframeSection(BaseModel):
    section_type: str = Field(
        description="One of: 'navbar', 'hero', 'sidebar', 'cards', 'form', 'terminal'"
    )
    heading: str = Field(description="Section heading or bar title")
    items: list[str] = Field(
        default_factory=list,
        description="Labels, features, buttons, or terminal lines in this section",
    )


class GitXRayStory(BaseModel):
    project_name: str
    one_liner: str
    problem_solved: str
    how_it_works_steps: list[str]
    app_kind: str = Field(
        description="One of: 'web_app', 'mobile_app', 'api_or_cli', 'library'"
    )
    nodes: list[BlueprintNode] = Field(
        description="4 to 7 high-level nodes representing how data moves through the project"
    )
    edges: list[BlueprintEdge]
    wireframe: list[WireframeSection]
    guide_context: str = Field(
        description="Compressed factual brief used by the AI Tour Guide"
    )


class GitXRayReport(GitXRayStory):
    repo_url: str | None = None
    file_tree: list[RepoFile] = Field(default_factory=list)
    tree_truncated: bool = False
    languages: dict[str, int] = Field(default_factory=dict)
    preview: RepoPreview | None = None


class AnalyzeRequest(BaseModel):
    url: str = Field(..., min_length=1, description="Public GitHub repository URL")


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    guide_context: str = Field(..., min_length=1)
    question: str = Field(..., min_length=1)
    history: list[ChatMessage] = Field(default_factory=list)
    repo_url: str | None = None
    file_path: str | None = None


class ExplainFileRequest(BaseModel):
    repo_url: str = Field(..., min_length=1)
    path: str = Field(..., min_length=1)


class ExplainFileResponse(BaseModel):
    path: str
    explanation: str


class ChatResponse(BaseModel):
    answer: str
