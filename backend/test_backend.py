import asyncio
import json
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import HTTPException
from fastapi.testclient import TestClient

from demo_data import DEMO_REPORTS
from github_loader import (
    RepoSnapshot,
    fetch_file_content,
    fetch_repo_snapshot,
    parse_github_repo,
    select_high_signal_files,
)
from schemas import GitXRayReport


class TestGitHubLoader(unittest.TestCase):
    def test_parse_github_repo_variants(self):
        self.assertEqual(
            parse_github_repo("https://github.com/tiangolo/fastapi"),
            ("tiangolo", "fastapi"),
        )
        self.assertEqual(
            parse_github_repo("https://github.com/vercel/next.js.git"),
            ("vercel", "next.js"),
        )
        self.assertEqual(
            parse_github_repo("github.com/pallets/flask/tree/main/src"),
            ("pallets", "flask"),
        )

    def test_parse_github_repo_invalid(self):
        with self.assertRaises(Exception):
            parse_github_repo("https://example.com/not-github")

    def test_select_high_signal_files_filters_noise_and_prioritizes(self):
        fake_tree = [
            {"type": "blob", "path": "node_modules/react/index.js"},
            {"type": "blob", "path": "dist/bundle.js"},
            {"type": "blob", "path": "package-lock.json"},
            {"type": "blob", "path": "assets/logo.png"},
            {"type": "blob", "path": "src/components/Button.jsx"},
            {"type": "blob", "path": "README.md"},
            {"type": "blob", "path": "package.json"},
            {"type": "blob", "path": "backend/main.py"},
            {"type": "blob", "path": "backend/routes/auth.py"},
            {"type": "tree", "path": "src"},
        ]
        selected = select_high_signal_files(fake_tree, max_files=10)
        self.assertIn("README.md", selected)
        self.assertIn("package.json", selected)
        self.assertIn("backend/main.py", selected)
        self.assertIn("backend/routes/auth.py", selected)
        self.assertNotIn("node_modules/react/index.js", selected)
        self.assertNotIn("dist/bundle.js", selected)
        self.assertNotIn("package-lock.json", selected)
        self.assertNotIn("assets/logo.png", selected)
        self.assertEqual(selected[0], "README.md")

    def test_on_demand_file_fetch_rejects_traversal(self):
        with self.assertRaises(Exception):
            asyncio.run(
                fetch_file_content(
                    "https://github.com/tiangolo/fastapi",
                    "../.env",
                )
            )

    def test_private_repository_snapshot_is_rejected(self):
        client = MagicMock()
        client.__aenter__ = AsyncMock(return_value=client)
        client.__aexit__ = AsyncMock(return_value=False)
        client.get = AsyncMock(
            return_value=SimpleNamespace(
                status_code=200,
                json=lambda: {"private": True},
            )
        )

        with patch("github_loader.httpx.AsyncClient", return_value=client):
            with self.assertRaises(HTTPException) as raised:
                asyncio.run(fetch_repo_snapshot("https://github.com/acme/private"))

        self.assertEqual(raised.exception.status_code, 403)
        client.get.assert_awaited_once()

    def test_private_file_fetch_is_rejected_before_reading_contents(self):
        client = MagicMock()
        client.__aenter__ = AsyncMock(return_value=client)
        client.__aexit__ = AsyncMock(return_value=False)
        client.get = AsyncMock(
            return_value=SimpleNamespace(
                status_code=200,
                json=lambda: {"private": True},
            )
        )

        with patch("github_loader.httpx.AsyncClient", return_value=client):
            with self.assertRaises(HTTPException) as raised:
                asyncio.run(
                    fetch_file_content(
                        "https://github.com/acme/private",
                        "src/main.py",
                    )
                )

        self.assertEqual(raised.exception.status_code, 403)
        client.stream.assert_not_called()

    def test_on_demand_file_fetch_returns_text(self):
        client = MagicMock()
        client.__aenter__ = AsyncMock(return_value=client)
        client.__aexit__ = AsyncMock(return_value=False)
        client.get = AsyncMock(
            return_value=SimpleNamespace(
                status_code=200,
                json=lambda: {"default_branch": "main"},
            )
        )
        response = MagicMock()
        response.status_code = 200
        response.headers = {"content-type": "text/plain", "content-length": "13"}

        async def file_chunks():
            yield b"print('hello')"

        response.aiter_bytes = file_chunks
        stream_context = MagicMock()
        stream_context.__aenter__ = AsyncMock(return_value=response)
        stream_context.__aexit__ = AsyncMock(return_value=False)
        client.stream.return_value = stream_context

        with patch("github_loader.httpx.AsyncClient", return_value=client):
            content = asyncio.run(
                fetch_file_content(
                    "https://github.com/tiangolo/fastapi",
                    "src/main.py",
                )
            )

        self.assertEqual(content, "print('hello')")
        self.assertIn("/contents/src/main.py?ref=main", client.stream.call_args.args[1])


class TestSchemasAndDemos(unittest.TestCase):
    def test_demo_reports_validate_against_schema(self):
        self.assertGreaterEqual(len(DEMO_REPORTS), 3)
        for demo in DEMO_REPORTS:
            report = GitXRayReport.model_validate(demo["report"])
            self.assertGreaterEqual(len(report.nodes), 4)
            self.assertLessEqual(len(report.nodes), 7)
            node_ids = {node.id for node in report.nodes}
            for edge in report.edges:
                self.assertIn(edge.source, node_ids)
                self.assertIn(edge.target, node_ids)


class TestFastAPIEndpoints(unittest.TestCase):
    def setUp(self):
        from main import app

        self.client = TestClient(app)

    def test_health_endpoint(self):
        resp = self.client.get("/api/health")
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["status"], "ok")
        self.assertIn("gemini_configured", body)

    def test_demos_endpoint_and_schema_validity(self):
        resp = self.client.get("/api/demos")
        self.assertEqual(resp.status_code, 200)
        demos = resp.json()["demos"]
        self.assertGreaterEqual(len(demos), 3)
        for demo in demos:
            report = GitXRayReport.model_validate(demo["report"])
            self.assertGreaterEqual(len(report.nodes), 4)
            self.assertLessEqual(len(report.nodes), 7)

    def test_analyze_endpoint_mocked(self):
        sample_report = self.client.get("/api/demos").json()["demos"][0]["report"]
        mock_client = MagicMock()
        mock_client.interactions.create.return_value = SimpleNamespace(
            output_text=json.dumps(sample_report)
        )

        with (
            patch(
                "main.fetch_repo_snapshot",
                new=AsyncMock(
                    return_value=RepoSnapshot(
                        digest="Repo digest",
                        owner="demo",
                        repo="shortlink-studio",
                        repo_url="https://github.com/demo/shortlink-studio",
                        file_tree=[{"path": "README.md", "type": "blob"}],
                        tree_truncated=False,
                        languages={"Python": 2000, "TypeScript": 1000},
                        preview={
                            "homepage": "https://example.com",
                            "stackblitz": "https://stackblitz.com/github/demo/shortlink-studio?embed=1",
                            "card": "https://opengraph.githubassets.com/1/demo/shortlink-studio",
                        },
                    )
                ),
            ),
            patch("main.get_genai_client", return_value=mock_client),
            patch.dict(
                "os.environ",
                {"GEMINI_ANALYSIS_MODEL": "gemini-test"},
                clear=False,
            ),
        ):
            resp = self.client.post(
                "/api/analyze",
                json={"url": "https://github.com/demo/shortlink-studio"},
            )

        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["project_name"], sample_report["project_name"])
        self.assertEqual(data["repo_url"], "https://github.com/demo/shortlink-studio")
        self.assertEqual(data["file_tree"][0]["path"], "README.md")
        self.assertEqual(data["languages"]["Python"], 2000)
        self.assertEqual(data["preview"]["homepage"], "https://example.com")
        mock_client.interactions.create.assert_called_once()
        self.assertEqual(mock_client.interactions.create.call_args.kwargs["model"], "gemini-test")

    def test_chat_endpoint_mocked(self):
        mock_client = MagicMock()
        mock_client.interactions.create.return_value = SimpleNamespace(
            output_text="It saves your short links in a fast digital notebook called Link Vault."
        )

        with (
            patch("main.get_genai_client", return_value=mock_client),
            patch(
                "main.fetch_file_content",
                new=AsyncMock(return_value="def create_link(): pass"),
            ) as fetch_file,
        ):
            resp = self.client.post(
                "/api/chat",
                json={
                    "guide_context": "Project: ShortLink Studio.",
                    "question": "Where is user data stored?",
                    "history": [],
                    "repo_url": "https://github.com/demo/shortlink-studio",
                    "file_path": "backend/main.py",
                },
            )

        self.assertEqual(resp.status_code, 200)
        self.assertIn("Link Vault", resp.json()["answer"])
        fetch_file.assert_awaited_once_with(
            "https://github.com/demo/shortlink-studio",
            "backend/main.py",
        )

    def test_file_explanation_endpoint_mocked(self):
        mock_client = MagicMock()
        mock_client.interactions.create.return_value = SimpleNamespace(
            output_text="This file starts the project's web server."
        )

        with (
            patch("main.fetch_file_content", new=AsyncMock(return_value="app.run()")),
            patch("main.get_genai_client", return_value=mock_client),
            patch.dict(
                "os.environ",
                {"GEMINI_ANALYSIS_MODEL": "", "GEMINI_MODEL": ""},
                clear=False,
            ),
        ):
            resp = self.client.post(
                "/api/file/explain",
                json={
                    "repo_url": "https://github.com/demo/project",
                    "path": "app.py",
                },
            )

        self.assertEqual(resp.status_code, 200)
        self.assertEqual(
            resp.json()["explanation"],
            "This file starts the project's web server.",
        )
        self.assertEqual(mock_client.interactions.create.call_args.kwargs["model"], "gemini-2.5-flash")

    def test_missing_api_key_returns_503(self):
        from main import get_genai_client

        get_genai_client.cache_clear()
        with patch.dict("os.environ", {"GEMINI_API_KEY": ""}, clear=False):
            resp = self.client.post(
                "/api/chat",
                json={"guide_context": "Test brief", "question": "Hello?"},
            )
        self.assertEqual(resp.status_code, 503)


if __name__ == "__main__":
    unittest.main()
