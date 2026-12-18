"""Run with python -m streamlit run streamlit_app.py"""

import time, json
import streamlit as st
from engine import Query, agent
from providers import MODEL, MODELS, ISSUE, G, F, status, ProviderError

st.set_page_config(page_title="WebLens · Research", page_icon="🔎", layout="centered")
st.markdown(
    """<style>
.stApp{background:radial-gradient(ellipse at 80% 0%,#14b8a71a,transparent 54%),radial-gradient(ellipse at 14% 25%,#3b82f61a,transparent 58%)}
.block-container{max-width:900px;padding-top:4rem}
div[data-testid=stForm]{border:1px solid #2563eb55;border-radius:22px;padding:1.3rem;box-shadow:0 14px 42px #2563eb14}
h1{letter-spacing:-.05em}
</style>""",
    unsafe_allow_html=True,
)
if "past" not in st.session_state:
    st.session_state.past = []
past = st.session_state.past
with st.sidebar:
    st.title("WebLens AI")
    st.caption("Research workspace")
    mode = st.selectbox(
        "Search mode",
        ["Auto", "Web Search", "Reader", "Deep Research", "Compare", "Extract", "Jobs"],
    )
    preferred = st.selectbox("Gemini model", MODELS)
    limit = st.slider("Pages per query", 3, 5, 5)
    lang = st.selectbox("Answer language", ["English", "Tamil", "Hindi"])
    domain = st.text_input("Limit search to domain", placeholder="example.org")
    days = st.selectbox(
        "Published within",
        [0, 1, 7, 30, 365],
        format_func=lambda x: f"{x} days" if x else "Any time",
    )
    st.divider()
    st.caption("Current session")
    for i, row in enumerate(past):
        if st.button(row["q"][:58], key=f"past{i}", use_container_width=True):
            st.session_state.current = row
    if past and st.button("Clear session"):
        st.session_state.past = []
        st.session_state.pop("current", None)
        st.rerun()
st.caption("WEBLENS    /    " + mode.upper())
st.title("What can I help you find?")
if ISSUE:
    st.error(ISSUE)
if not G or not F:
    st.info(
        "Sample works offline. "
        + ("Set a Gemini key for AI answers. " if not G else "")
        + ("Search uses Wikipedia until you add a Firecrawl key." if not F else "")
    )
active = st.session_state.get("current", {})
fields = {}
with st.form("research"):
    q = st.text_area(
        "Question or public URL",
        placeholder="Find recent AI internships at Chennai startups and cite each opening.",
        max_chars=2000,
    )
    if mode == "Extract":
        template = st.text_area(
            "Field names and types · text, number, list, boolean",
            value='{"company":"text","role":"text","location":"text","link":"text"}',
        )
    resume = (
        st.text_input("Skills for matching", placeholder="Python, SQL, FastAPI")
        if mode == "Jobs"
        else ""
    )
    follow = st.checkbox(
        "Use previous research as context",
        disabled=not active or active.get("demo", False),
    )
    a, b = st.columns(2)
    submit = a.form_submit_button(
        "Run research", type="primary", use_container_width=True
    )
    sample = b.form_submit_button("View sample", use_container_width=True)
if submit or sample:
    try:
        if not sample and not q.strip():
            raise ProviderError("Enter a question or URL.")
        if not sample and mode == "Extract":
            try:
                fields = json.loads(template)
            except ValueError:
                raise ProviderError(
                    "Enter a JSON object with quoted field names and types."
                )
            if (
                not isinstance(fields, dict)
                or not fields
                or any(
                    v not in ("text", "number", "list", "boolean")
                    for v in fields.values()
                )
            ):
                raise ProviderError("Use text, number, list or boolean for each field.")
        p = Query(
            q="AI internships in Tamil Nadu" if sample else q.strip(),
            mode="Jobs" if sample else mode,
            demo=sample,
            preferred=preferred,
            fields=fields,
            lang=lang,
            domain=domain.strip(),
            days=days,
            limit=limit,
            resume=resume,
        )
        t = time.monotonic()
        output = st.empty()
        claims = []
        with st.status("Research in progress", expanded=True) as log:
            for channel, data in agent.stream(
                dict(p=p, old=active if follow and not sample else {}),
                stream_mode=["updates", "custom"],
            ):
                if channel == "custom":
                    if "progress" in data:
                        st.write(data["progress"])
                    else:
                        claims.append(data["text"])
                        output.text("\n".join(claims))
                else:
                    stage, s = next(iter(data.items()))
                    st.caption(stage.capitalize() + " complete")
            output.empty()
            log.update(label="Research complete", state="complete", expanded=False)
        active = {
            k: s[k]
            for k in [
                "claims",
                "docs",
                "rows",
                "warnings",
                "route",
                "used_model",
                "calls",
            ]
            if k in s
        }
        active.update(q=p.q, demo=p.demo, elapsed=round(time.monotonic() - t, 2))
        past.insert(0, active)
        del past[15:]
        st.session_state.current = active
        st.rerun()
    except ValueError as e:
        st.error(
            str(e)
            if type(e) in (ProviderError, ValueError)
            else "Check your input fields."
        )
        active = {}
    except Exception:
        st.error(
            "Request failed. Check connectivity, provider settings and limits, then try again."
        )
        active = {}
if active:
    if active["demo"]:
        st.warning("Offline sample · Fictional records")
    st.subheader(active["q"])
    st.caption(
        f"{active['route']}  ·  {active.get('used_model', 'Excerpts')}  ·  {active['elapsed']} s"
    )
    for w in active["warnings"]:
        st.warning(w)
    answer, table, structured = st.tabs(["Answer", "Compare", "JSON"])
    with answer:
        for c in active["claims"]:
            st.text(c["text"])
            if c.get("source"):
                i = c["source"]
                d = active["docs"][i - 1]
                if d["url"]:
                    st.link_button(f"[{i}] {d['title']}", d["url"])
                with st.expander(f"Evidence [{i}]"):
                    st.text(c["evidence"])
    with table:
        if active["rows"]:
            st.dataframe(active["rows"], hide_index=True)
        else:
            st.caption("No structured records.")
    with structured:
        st.json(active["rows"])
        st.download_button(
            "Download JSON",
            json.dumps(active["rows"], ensure_ascii=False, indent=2),
            "research.json",
            "application/json",
        )
    if active["docs"]:
        st.subheader("Sources")
    for i, d in enumerate(active["docs"], 1):
        if d["url"]:
            st.link_button(f"[{i}] {d['title']}", d["url"])
        with st.expander(f"Page text [{i}]"):
            st.text(d["text"])
with st.sidebar:
    st.divider()
    for k in ("Gemini", "Firecrawl"):
        info = status()[k]
        st.caption(k + " · " + ("Configured" if info["configured"] else "Key missing"))
        if info["last"]:
            st.caption(
                f"Last attempt {info['last']['result']} · {info['last']['ms']} ms"
            )
