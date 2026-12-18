import os, tempfile, unittest, json
from unittest.mock import patch
from fastapi.testclient import TestClient

os.environ["WEBLENS_DB"] = tempfile.mktemp()
from server import app, check, sql
import engine

headers = {"X-WebLens": "1"}


class Tests(unittest.TestCase):
    def setUp(self):
        self.c = TestClient(app, headers=headers)
        self.c.get("/api/me")

    def run_query(self, **kw):
        r = self.c.post("/api/search", json={"q": "AI internships", **kw})
        return json.loads(r.text.strip().split("data: ")[-1])["result"]

    def test_demo(self):
        r = self.run_query(demo=True, resume="SQL Pandas Python")
        self.assertEqual(r["rows"][0]["match_percent"], 100)
        self.assertEqual(self.c.get("/api/excel/" + str(r["id"])).content[:2], b"PK")
        guest = TestClient(app)
        guest.get("/api/me")
        self.assertEqual(guest.get("/api/run/" + str(r["id"])).status_code, 404)

    def test_account(self):
        for action in ["Register", "Logout", "Login"]:
            self.assertTrue(
                self.c.post(
                    "/api/auth",
                    json=dict(action=action, name="tester", password="abcdefgh"),
                ).is_success
            )

    def test_url(self):
        for url in ["http://127.0.0.1/", "http://[::1]/", "file:///etc/hosts"]:
            with self.assertRaises(ValueError):
                engine.validate(url)

    @patch("engine.G", "test")
    @patch(
        "engine.search",
        return_value=[dict(url="https://example.org", title="Test", text="Cost is 90")],
    )
    @patch(
        "engine.model",
        side_effect=[
            dict(name="search_web", args=dict(queries=["test"])),
            dict(
                claims=[
                    dict(text="Cost 90", source=1, evidence="Cost is 90"),
                    dict(text="Bad", source=1, evidence="95"),
                ],
                rows=[dict(price=90, source=1, evidence="90")],
            ),
        ],
    )
    def test_mock(self, *_):
        r = self.run_query(mode="Extract", fields={"price": "number"})
        self.assertEqual(len(r["claims"]), 1)
        self.assertEqual(r["rows"][0]["price"], 90)

    @patch("server.read", side_effect=[dict(text="old"), dict(text="new")])
    def test_monitor(self, *_):
        self.c.post("/api/change", json=dict(url="https://example.org"))
        check(self.c.get("/api/list").json()["watch"][0])
        self.assertEqual(
            self.c.get("/api/list").json()["watch"][0]["status"], "Changed"
        )

    @patch("engine.G", "test")
    @patch(
        "engine.search",
        return_value=[dict(url="https://example.org", title="Test", text="Cost is 90")],
    )
    @patch("engine.httpx.post")
    @patch("engine.httpx.stream")
    def test_stream(self, stream, post, search):
        post.return_value.raise_for_status.return_value.json.return_value = {
            "candidates": [
                {
                    "content": {
                        "parts": [
                            {
                                "functionCall": {
                                    "name": "search_web",
                                    "args": {"queries": ["price"]},
                                }
                            }
                        ]
                    }
                }
            ]
        }
        content = json.dumps(
            {
                "claims": [dict(text="Price is 90", source=1, evidence="Cost is 90")],
                "rows": [],
            }
        )
        stream.return_value.__enter__.return_value.iter_lines.return_value = [
            "data: "
            + json.dumps(
                {"candidates": [{"content": {"parts": [{"text": content[i : i + 9]}]}}]}
            )
            for i in range(0, len(content), 9)
        ]
        response = self.c.post("/api/search", json={"q": "price?"})
        self.assertIn('data: {"claim":', response.text)
        self.assertIn('data: {"result":', response.text)

    def test_endpoints(self):
        for route in (
            "/health",
            "/api/health",
            "/v1/models",
            "/api/models",
            "/api/analytics",
            "/api/providers/status",
            "/favicon.ico",
        ):
            self.assertEqual(self.c.get(route).status_code, 200, route)

    def test_keys(self):
        from providers import keys

        self.assertEqual(keys("same", "same")[:2], ("", ""))

    @patch("providers.time.sleep")
    @patch("providers.progress")
    def test_retry(self, *_):
        from providers import attempt, ProviderError
        import httpx

        seen = []

        def send(name, timeout):
            seen.append(name)
            if name == "first":
                httpx.Response(
                    503, request=httpx.Request("POST", "https://example.org")
                ).raise_for_status()
            return "ok"

        self.assertEqual(attempt("Gemini", send, ["first", "second"], {}), "ok")
        self.assertEqual(seen, ["first", "first", "second"])
        seen.clear()
        with self.assertRaises(ProviderError):
            attempt("Gemini", send, ["first", "second"], {"emitted": True})
        self.assertEqual(len(seen), 1)

    def test_quota(self):
        import httpx
        from providers import attempt, ProviderError

        for code in (401, 403, 429):
            trace = {}
            with self.assertRaises(ProviderError):
                attempt(
                    "Gemini",
                    lambda *_: httpx.Response(
                        code, request=httpx.Request("POST", "https://example.org")
                    ).raise_for_status(),
                    ["a", "b"],
                    trace,
                )
            self.assertEqual(trace["attempts"], 1)

    @patch("engine.G", "mock")
    @patch("engine.F", "mock-fire")
    @patch("providers.time.sleep")
    @patch("engine._model")
    @patch("engine.httpx.post")
    def test_outage(self, post, generate, sleep):
        import httpx, providers

        providers.cache.clear()
        post.return_value.raise_for_status.return_value.json.return_value = {
            "success": True,
            "data": {
                "web": [
                    {
                        "title": "Page",
                        "url": "https://example.org",
                        "markdown": "Public information",
                    }
                ]
                * 3
            },
        }
        generate.side_effect = httpx.HTTPStatusError(
            "outage",
            request=httpx.Request("POST", "https://example.org"),
            response=httpx.Response(503),
        )
        result = self.run_query()
        self.assertEqual(len(result["docs"]), 1)
        self.assertIn("Public information", result["claims"][0]["text"])
        self.assertIn("503", str(result["warnings"]))
        self.assertEqual(
            post.call_args.kwargs["json"]["scrapeOptions"]["formats"], ["markdown"]
        )
        self.assertEqual(self.run_query()["docs"], result["docs"])
        self.assertEqual(post.call_count, 1)

    def test_streamlit(self):
        from streamlit.testing.v1 import AppTest

        ui = AppTest.from_file("streamlit_app.py", default_timeout=20).run()
        ui.button[1].click().run()
        self.assertFalse(ui.exception)
        self.assertEqual(len(ui.json), 1)
