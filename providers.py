"""Provider handling shared by both interfaces. Never log credentials or provider response bodies."""

import os, re, time, random, threading, copy
from pathlib import Path
import httpx
from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name(".env"), override=True, encoding="utf-8-sig")


def keys(g, f):
    g, f = g.strip(), f.strip()
    if g and g == f:
        return (
            "",
            "",
            "Duplicate key blocked. Set separate Gemini and Firecrawl keys in the project .env and restart.",
        )
    if f.startswith(("AIza", "AQ.")):
        return g, "", "Firecrawl disabled. Use a separate key from firecrawl.dev."
    return g, f, ""


G, F, ISSUE = keys(os.getenv("GEMINI_API_KEY", ""), os.getenv("FIRECRAWL_API_KEY", ""))


def clean(name):
    name = name.strip().removeprefix("models/")
    return name if re.fullmatch(r"gemini-[a-zA-Z0-9._-]{1,64}", name) else ""


MODEL = clean(os.getenv("GEMINI_MODEL", "")) or "gemini-3.5-flash"
MODELS = list(
    dict.fromkeys(
        filter(
            bool,
            [MODEL]
            + [
                clean(x)
                for x in os.getenv(
                    "GEMINI_FALLBACKS", "gemini-flash-latest,gemini-3.5-flash-lite"
                ).split(",")
            ],
        )
    )
)[:4]
lock = threading.Lock()
stats = {}
cache = {}


class ProviderError(ValueError):
    pass


def progress(message):
    from langgraph.config import get_stream_writer

    try:
        emit = get_stream_writer()
    except (RuntimeError, LookupError, KeyError):
        return
    emit({"progress": message})


def status():
    with lock:
        return {
            "issue": ISSUE,
            "models": MODELS,
            **{
                k: {"configured": bool(v), "last": stats.get(k)}
                for k, v in [("Gemini", G), ("Firecrawl", F)]
            },
        }


def record(k, start, code, name):
    with lock:
        stats[k] = dict(
            result=code,
            model=name,
            ms=int((time.monotonic() - start) * 1000),
            at=time.time(),
        )


def attempt(provider, fn, models, trace):
    start = time.monotonic()
    choices = [models[0]] + models
    if provider == "Firecrawl":
        choices = choices[:2]
    timeout = 100 if provider == "Gemini" else 65
    for i, name in enumerate(choices):
        left = timeout - (time.monotonic() - start)
        if left <= 0:
            break
        t = time.monotonic()
        try:
            trace["attempts"] = trace.get("attempts", 0) + 1
            output = fn(name, min(36, left))
            record(provider, t, 200, name)
            if name:
                trace["used_model"] = name
            return output
        except (httpx.HTTPError, ProviderError) as e:
            resp = e.response if isinstance(e, httpx.HTTPStatusError) else None
            code = (
                resp.status_code
                if resp is not None
                else ("format" if isinstance(e, ProviderError) else "network")
            )
            record(provider, t, code, name)
            if trace.get("emitted"):
                raise ProviderError(
                    "Gemini stream interrupted after partial output. Retry the search."
                ) from None
            if isinstance(e, ProviderError):
                raise
            if code == 404 and provider == "Gemini" and i == 0:
                choices.pop(1)
            if code not in (408, 500, 502, 503, 504, "network") and not (
                code == 404 and provider == "Gemini"
            ):
                break
            if i + 1 == len(choices):
                break
            delay = 0.65 * 2**i + random.uniform(0, 0.3)
            if resp is not None and resp.headers.get("Retry-After", "").isdigit():
                delay = max(delay, int(resp.headers["Retry-After"]))
            if time.monotonic() + delay - start >= timeout:
                break
            msg = f"{provider} {code} · retrying with {choices[i + 1] or 'Firecrawl'}"
            trace.setdefault("warnings", []).append(msg)
            progress(msg)
            time.sleep(delay)
    reason = {
        400: "Check request format or key.",
        401: "Check the provider key.",
        402: "Check available credits.",
        403: "Check access and key restrictions.",
        404: "Check the endpoint or configured model.",
        429: "Rate or quota limit reached. Wait before retrying.",
        "network": "Check internet access and proxy settings.",
    }.get(code, "Service unavailable. Try again later.")
    raise ProviderError(f"{provider} {code}. {reason}")


def fire_search(body, key, trace):
    cachekey = (body["query"], body["limit"], body.get("tbs"))
    with lock:
        hit = cache.get(cachekey)
        if hit and time.monotonic() - hit[0] < 90:
            trace.setdefault("warnings", []).append(
                "Reused Firecrawl results from the last 90 seconds."
            )
            return copy.deepcopy(hit[1])

    def fetch(_, timeout):
        r = (
            httpx.post(
                "https://api.firecrawl.dev/v2/search",
                headers={"Authorization": "Bearer " + key},
                json=body,
                timeout=timeout,
            )
            .raise_for_status()
            .json()
        )
        web = (r.get("data") or {}).get("web", [])
        if r.get("success") is False or not isinstance(web, list):
            raise ProviderError("Firecrawl returned an unexpected response.")
        docs = [
            dict(
                url=x["url"],
                title=x.get("title") or x["url"],
                text=x["markdown"][:24000],
            )
            for x in web
            if isinstance(x, dict)
            and x.get("url")
            and isinstance(x.get("markdown"), str)
            and x["markdown"].strip()
        ]
        if not docs:
            raise ProviderError(
                "Firecrawl returned no readable Markdown. Broaden the query or try a public URL."
            )
        return docs

    docs = attempt("Firecrawl", fetch, [""], trace)
    with lock:
        if len(cache) >= 24:
            cache.pop(next(iter(cache)))
        cache[cachekey] = (time.monotonic(), copy.deepcopy(docs))
    return docs
