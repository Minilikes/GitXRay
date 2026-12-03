import json
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi.testclient import TestClient

from demo_data import DEMO_REPORTS
from github_loader import parse_github_repo, select_high_signal_files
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
            patch("main.fetch_repo_digest", new=AsyncMock(return_value="Repo digest")),
            patch("main.get_genai_client", return_value=mock_client),
        ):
            resp = self.client.post(
                "/api/analyze",
                json={"url": "https://github.com/demo/shortlink-studio"},
            )

        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["project_name"], sample_report["project_name"])
        mock_client.interactions.create.assert_called_once()

    def test_chat_endpoint_mocked(self):
        mock_client = MagicMock()
        mock_client.interactions.create.return_value = SimpleNamespace(
            output_text="It saves your short links in a fast digital notebook called Link Vault."
        )

        with patch("main.get_genai_client", return_value=mock_client):
            resp = self.client.post(
                "/api/chat",
                json={
                    "guide_context": "Project: ShortLink Studio.",
                    "question": "Where is user data stored?",
                    "history": [],
                },
            )

        self.assertEqual(resp.status_code, 200)
        self.assertIn("Link Vault", resp.json()["answer"])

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
