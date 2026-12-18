"""Run locally with fresh credentials. Uses real provider requests and may consume credits."""

from engine import Query, model, search, agent
from providers import F, G, MODEL, ISSUE, ProviderError, status

if __name__ == "__main__":
    if ISSUE:
        print(ISSUE)
    if not F or not G:
        raise SystemExit(
            "Set two separate provider keys in the .env alongside this file."
        )

    def test(name, fn):
        try:
            print(name, fn())
            return True
        except ProviderError as e:
            print(name, str(e))
        except Exception as e:
            print(name, type(e).__name__, "Check network and configuration.")
        return False

    def gemini():
        trace = {}
        model(
            "Choose search_web with one query on Python programming.", True, trace=trace
        )
        return "tool call OK with " + trace["used_model"]

    def fire():
        docs = search(
            "Python programming language official documentation",
            Query(q="Python", limit=3),
        )
        return f"{len(docs)} readable pages"

    def full():
        result = agent.invoke(
            dict(
                p=Query(
                    q="Python programming language official documentation",
                    mode="Web Search",
                    limit=3,
                ),
                old={},
            )
        )
        if result.get("offline") or not result["claims"] or not result["docs"]:
            raise ProviderError(
                "No complete AI response. Check provider status and citation warnings."
            )
        return f"{len(result['claims'])} claims with matched quotes via {result['used_model']}"

    a = test("Gemini", gemini)
    b = test("Firecrawl", fire)
    if not (a and b and test("Combined workflow", full)):
        raise SystemExit(1)
