import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  History,
  Bookmark,
  Settings2,
  ScanSearch,
  Globe2,
  Braces,
  GitCompareArrows,
  BriefcaseBusiness,
  Radio,
  Menu,
  Sun,
  Moon,
  Command,
  ArrowUp,
  ArrowUpRight,
  SlidersHorizontal,
  X,
  Search,
  Sparkles,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Paperclip,
  Activity,
  Trash2,
  UserRound,
  Check,
  CircleHelp,
  Layers,
  Download,
  Clock3,
  Square,
  Link2,
} from "lucide-react";
import { Lens, Globe } from "./visuals";
import "@fontsource-variable/inter/index.css";
import "./style.css";
const modes: any = {
  Auto: Sparkles,
  "Web Search": Globe2,
  "Deep Research": ScanSearch,
  Reader: BookOpen,
  Compare: GitCompareArrows,
  Extract: Braces,
  Jobs: BriefcaseBusiness,
};
const cards: any = [
  ["Deep Research", "Explore a topic in depth", "var(--shade-1)"],
  ["Reader", "Summarize any URL", "var(--shade-2)"],
  ["Compare", "See sites side by side", "var(--shade-3)"],
  ["Extract", "Turn pages into JSON", "var(--shade-4)"],
];
const ideas = [
  "How do AI agents use tools?",
  "Compare solar and wind energy",
  "What is quantum computing?",
];
const modeColors: any = {
  Auto: "#8b5cf6",
  "Web Search": "#0ea5e9",
  "Deep Research": "#7c3aed",
  Reader: "#10b981",
  Compare: "#ec4899",
  Extract: "#f97316",
  Jobs: "#06b6d4",
};
async function api(path: string, data?: any) {
  let r = await fetch("/api/" + path, {
    headers: { "Content-Type": "application/json", "X-WebLens": "1" },
    ...(data !== undefined
      ? {
          method: "POST",
          body: data instanceof File ? data : JSON.stringify(data),
        }
      : {}),
  });
  if (!r.ok) {
    let x = await r.json();
    throw Error(
      typeof x.detail === "string"
        ? x.detail
        : "Check your input and try again.",
    );
  }
  return r.json();
}
function App() {
  const [providers, setProviders] = state<any>({ models: [] });
  useEffect(() => {
    api("providers/status")
      .then(setProviders)
      .catch(() => {});
  }, []);

  const [me, M] = state<any>({}),
    [list, L] = state<any>({ history: [], watch: [] }),
    [view, V] = state("Search"),
    [q, Q] = state(""),
    [mode, B] = state("Auto"),
    [modal, D] = state(""),
    [dark, T] = state(localStorage.dark === "true"),
    [collapsed, setCollapsed] = state(localStorage.collapsed === "true"),
    [drawer, N] = state(false),
    [result, R] = state<any>(null),
    [busy, W] = state(false),
    [steps, S] = state<string[]>([]),
    [error, E] = state(""),
    [tab, A] = state("Answer"),
    [src, U] = state(0),
    [toast, H] = state(""),
    [opts, O] = state({
      preferred: "",
      limit: 5,
      days: 0,
      domain: "",
      lang: "English",
    }),
    [fields, J] = state([
      ["name", "text"],
      ["price", "number"],
      ["features", "list"],
    ]),
    [resume, P] = state(""),
    [find, I] = state(""),
    [group, K] = state(""),
    [partial, Y] = state<any[]>([]);
  let input = useRef<HTMLTextAreaElement>(null),
    abort = useRef<AbortController>(null),
    dialog = useRef<HTMLDialogElement>(null);
  let refresh = () => api("list").then(L);
  function warn(e: any) {
    H(e.message || String(e));
  }
  function change(data: any) {
    return api("change", data).then(refresh).catch(warn);
  }
  useEffect(() => {
    api("me")
      .then((x) => {
        M(x);
        refresh().catch(warn);
      })
      .catch(() => E("Server unavailable. Start FastAPI and reconnect."));
    let key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        D("Commands");
      }
      if (e.key === "Escape") N(false);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
    I("");
  }, [modal]);
  useEffect(() => {
    if (toast) {
      let t = setTimeout(() => H(""), 3500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.dark = dark;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#08080d" : "#f7f7fc");
  }, [dark]);
  useEffect(() => {
    localStorage.collapsed = collapsed;
  }, [collapsed]);
  function nav(v: string) {
    if (busy) return;
    D("");
    N(false);
    V(v);
    K("");
    E("");
    R(null);
    Q("");
    B("Auto");
    window.scrollTo(0, 0);
  }
  function choose(m: string) {
    B(m);
    D(m === "Extract" ? "Schema" : m === "Jobs" ? "Resume" : "");
    N(false);
    input.current?.focus();
  }
  async function run(question = q, demo = false, kind = mode) {
    if (!question.trim() || busy) return;
    let previous = result?.demo ? null : result;
    let sample = demo;
    W(true);
    E("");
    R(null);
    S([]);
    Y([]);
    A("Answer");
    Q("");
    D("");
    window.scrollTo(0, 0);
    abort.current = new AbortController();
    try {
      let r = await fetch("/api/search", {
        method: "POST",
        signal: abort.current.signal,
        headers: { "Content-Type": "application/json", "X-WebLens": "1" },
        body: JSON.stringify({
          q: question,
          mode: kind,
          ...opts,
          fields: kind === "Extract" ? Object.fromEntries(fields) : {},
          resume: kind === "Jobs" ? resume : "",
          previous: previous?.id || 0,
          demo: sample,
        }),
      });
      if (!r.ok || !r.body) throw Error("Check your query length and filters.");
      let reader = r.body.pipeThrough(new TextDecoderStream()).getReader(),
        buffer = "";
      while (true) {
        let { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        let chunks = buffer.split("\n\n");
        buffer = chunks.pop()!;
        for (let line of chunks) {
          let ev = JSON.parse(line.slice(6));
          if (ev.error) {
            api("providers/status")
              .then(setProviders)
              .catch(() => {});
            throw Error(ev.error);
          }
          if (ev.step) S((a) => [...a, ev.step]);
          if (ev.claim) Y((a) => [...a, ev.claim]);
          if (ev.result) {
            api("providers/status")
              .then(setProviders)
              .catch(() => {});
            R(ev.result);
            B("Auto");
            refresh().catch(warn);
          }
        }
      }
    } catch (e: any) {
      Q(question);
      E(e.name === "AbortError" ? "Search stopped" : e.message);
      R(previous);
    } finally {
      W(false);
    }
  }
  function show(id: number) {
    if (busy) return;
    api("run/" + id)
      .then((x) => {
        nav("Search");
        R(x);
        A("Answer");
        S([]);
      })
      .catch(warn);
  }
  function cite(i: number) {
    U(i - 1);
    D("Source");
  }
  let history = list.history,
    saved = history.find((x: any) => x.id === result?.id)?.collection;
  function download(fmt: string) {
    if (fmt === "PDF") {
      window.print();
      return;
    }
    if (fmt === "Excel") {
      location.href = "/api/excel/" + result.id;
      return;
    }
    let rows = result.rows,
      keys = Object.keys(rows[0] || {}),
      csv = (v: any) =>
        '"' +
        String(v ?? "")
          .replace(/^([=+@\-\t\r])/, "'$1")
          .replaceAll('"', '""') +
        '"';
    let body =
      fmt === "JSON"
        ? JSON.stringify(rows, null, 2)
        : fmt === "CSV"
          ? [keys, ...rows.map((x: any) => keys.map((k) => x[k]))]
              .map((r) => r.map(csv).join(","))
              .join("\r\n")
          : "# " +
            result.q +
            "\n\n" +
            result.claims
              .map((c: any) => c.text + " [" + c.source + "]")
              .join("\n\n") +
            "\n\n" +
            result.docs
              .map((d: any, i: number) => i + 1 + ". " + d.url)
              .join("\n");
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([body], { type: "text/plain;charset=utf-8" }),
    );
    a.download = "research." + (fmt === "Markdown" ? "md" : fmt.toLowerCase());
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  let Icon = modes[mode],
    home = view === "Search" && !result && !busy;
  let doc = result?.docs[src];
  function records(items: any[]) {
    return items.map((x) => (
      <div className="line" key={x.id}>
        <button className="flex-1 text-left" onClick={() => show(x.id)}>
          <Clock3 />
          {x.q}
          <small>{x.collection}</small>
        </button>
        <button
          type="button"
          title="Delete research"
          aria-label={"Delete research: " + x.q}
          onClick={() =>
            confirm("Delete this research?") && change({ id: x.id })
          }
        >
          <Trash2 />
        </button>
      </div>
    ));
  }
  function sources() {
    return result.docs.map((d: any, i: number) => (
      <button key={i} className="source" onClick={() => cite(i + 1)}>
        <strong>
          [{i + 1}] {d.title}
        </strong>
        <small>{d.url || "Sample data"}</small>
      </button>
    ));
  }
  return (
    <div
      className="layout"
      style={{ "--mode": modeColors[mode] || "#8b5cf6" } as React.CSSProperties}
    >
      <a className="skip" href="#main">
        Skip to content
      </a>
      {drawer && (
        <button
          type="button"
          className="shade"
          aria-label="Close navigation"
          onClick={() => N(false)}
        />
      )}
      <aside
        className={[drawer && "open", collapsed && "collapsed"]
          .filter(Boolean)
          .join(" ")}
      >
        <div className="brand-row">
          <div className="brand">
            <img src="/icon192.png" width="34" alt="" />
            <span className="brand-name">
              WebLens <span className="ai">AI</span>
            </span>
          </div>
          <button
            type="button"
            className="rail-toggle"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <ChevronRight /> : <ChevronLeft />}
          </button>
        </div>
        <button
          type="button"
          className="primary"
          aria-label="New search"
          title="New search"
          onClick={() => {
            nav("Search");
            setTimeout(() => input.current?.focus(), 50);
          }}
        >
          <Plus />
          <span className="label">New search</span>
        </button>
        {[
          ["Search", Search],
          ["History", History],
          ["Collections", Bookmark],
          ["Monitors", Radio],
          ["Job match", BriefcaseBusiness],
          ["Usage", Activity],
        ].map(([v, C]: any) => (
          <button
            type="button"
            key={v}
            aria-label={v}
            title={v}
            className={
              (view === v && (v !== "Search" || mode !== "Jobs")) ||
              (v === "Job match" && mode === "Jobs")
                ? "active"
                : ""
            }
            onClick={() => {
              if (v === "Job match") {
                nav("Search");
                choose("Jobs");
              } else nav(v);
            }}
          >
            <C />
            <span className="label">{v}</span>
            {v === "Monitors" &&
              list.watch.some((x: any) => x.status === "Changed") && (
                <i className="nav-dot" aria-hidden="true" />
              )}
          </button>
        ))}
        <hr />
        <span className="side-heading">Recent searches</span>
        {history.slice(0, 5).map((x: any) => (
          <button
            type="button"
            className="recent"
            key={x.id}
            title={x.q}
            onClick={() => show(x.id)}
          >
            <Clock3 />
            <span className="label truncate">{x.q}</span>
          </button>
        ))}
        {!history.length && (
          <small className="empty-note">Your searches will appear here.</small>
        )}
        <div className="mt-auto" />
        <div className="side-foot">
          <button
            type="button"
            className="account"
            aria-label={"Account: " + (me.name || "Workspace")}
            title={me.name || "Workspace"}
            onClick={() => D("Account")}
          >
            <UserRound />
            <span className="label">
              <span className="truncate">{me.name || "Workspace"}</span>
              <small>{me.name === "Guest" ? "Sign in" : "Account"}</small>
            </span>
          </button>
          <button
            type="button"
            aria-label="Settings"
            title="Settings"
            onClick={() => D("Settings")}
          >
            <Settings2 />
            <span className="label">Settings</span>
          </button>
        </div>
      </aside>
      <main id="main" tabIndex={-1} className={collapsed ? "collapsed" : ""}>
        <header>
          <button className="mobile" aria-label="Menu" onClick={() => N(true)}>
            <Menu />
          </button>
          <button onClick={() => D("Settings")}>
            <i className="dot" />
            {me.web ? "Live web" : "Wikipedia"}{" "}
            {me.ai ? "+ Gemini" : "· Reader mode"}
          </button>
          <div className="grow" />
          <button
            className="cmd"
            title="Commands"
            onClick={() => D("Commands")}
          >
            <Command /> Ctrl K
          </button>
          <button
            type="button"
            title={dark ? "Switch to light theme" : "Switch to dark theme"}
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            aria-pressed={dark}
            onClick={() => T(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button title="Help" onClick={() => D("Settings")}>
            <CircleHelp />
          </button>
        </header>
        {view === "Search" ? (
          <>
            {home && providers.issue && (
              <p className="error">{providers.issue}</p>
            )}
            {home && (
              <>
                <Lens busy={false} />
                <h1>
                  What can I help you <em>find?</em>
                </h1>
              </>
            )}
            <section className="wrap" key={view}>
              {busy && (
                <div className="panel research-panel">
                  <Lens busy />
                  <div className="activity" role="status" aria-live="polite">
                    {!steps.length && (
                      <span className="step current">
                        <Activity />
                        Planning research…
                      </span>
                    )}
                    {steps.map((s, i) => (
                      <span
                        key={i}
                        className={
                          i === steps.length - 1 ? "step current" : "step"
                        }
                      >
                        {i === steps.length - 1 ? <Activity /> : <Check />}
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="progress-sweep" aria-hidden="true">
                    <span />
                  </div>
                  <p className="research-hint">
                    {partial.length
                      ? "Drafting a cited answer from the sources gathered so far."
                      : "WebLens is researching your question and preparing cited results."}
                  </p>
                  {!partial.length && (
                    <div className="answer-skeleton" aria-hidden="true">
                      <span className="skeleton skeleton-long" />
                      <span className="skeleton skeleton-mid" />
                      <span className="skeleton skeleton-short" />
                    </div>
                  )}
                  {partial.map((c, i) => (
                    <p key={i}>{c.text}</p>
                  ))}
                </div>
              )}
              {result && (
                <article className="panel">
                  <div className="flex flex-wrap items-center gap-2">
                    <small>
                      {result.demo
                        ? "Sample · fictional records"
                        : result.mode + " · " + result.docs.length + " sources"}
                    </small>
                    <div className="grow" />
                    <button onClick={() => D("Save")}>
                      <Bookmark />
                      {saved || "Save"}
                    </button>
                    <button onClick={() => D("Export")}>
                      <Download />
                      Export
                    </button>
                  </div>
                  <h2>{result.q}</h2>
                  <div className="tabs">
                    {["Answer", "Sources", "Table", "JSON", "Activity"].map(
                      (v) => (
                        <button
                          key={v}
                          className={tab === v ? "active" : ""}
                          onClick={() => A(v)}
                        >
                          {v}
                        </button>
                      ),
                    )}
                  </div>
                  <small>
                    {result.model}{" "}
                    {result.elapsed != null && String(result.elapsed) + " s"}
                  </small>
                  {result.warnings.map((w: string) => (
                    <p key={w}>{w}</p>
                  ))}
                  {tab === "Answer" && (
                    <>
                      {result.claims.map((c: any, i: number) => (
                        <p key={i}>
                          {c.text}{" "}
                          {!!c.source && (
                            <button
                              className="cite"
                              onClick={() => cite(c.source)}
                            >
                              [{c.source}]
                            </button>
                          )}
                        </p>
                      ))}
                      {sources()}
                    </>
                  )}
                  {tab === "Sources" && sources()}
                  {tab === "JSON" && (
                    <pre>{JSON.stringify(result.rows, null, 2)}</pre>
                  )}
                  {tab === "Table" && (
                    <div className="overflow-auto">
                      <table>
                        <tbody>
                          {Object.keys(result.rows[0] || {})
                            .filter((k) => k !== "evidence")
                            .map((k) => (
                              <tr key={k}>
                                <th>{k}</th>
                                {result.rows.map((r: any, i: number) => (
                                  <td key={i}>
                                    {k === "source" ? (
                                      <button onClick={() => cite(r[k])}>
                                        [{r[k]}]
                                      </button>
                                    ) : (
                                      String(r[k] ?? "—")
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {tab === "Activity" && (
                    <>
                      {steps.map((s) => (
                        <p key={s}>✓ {s}</p>
                      ))}
                      <p>
                        Route · {result.route} · {result.calls} provider calls
                      </p>
                    </>
                  )}
                  {!result.demo && (
                    <div className="flex gap-2 flex-wrap mt-4">
                      {(
                        result.follow || [
                          "Summarize the key findings",
                          "Compare the sources",
                        ]
                      ).map((s: string) => (
                        <button className="chip" key={s} onClick={() => run(s)}>
                          {s}
                          <ArrowUpRight />
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              )}
              {error && (
                <p className="error" role="alert">
                  {error} <button onClick={() => run()}>Retry</button>
                </p>
              )}
              <div className={busy ? "frame searching" : "frame"}>
                <div className="composer">
                  <textarea
                    ref={input}
                    aria-label="Research question"
                    rows={2}
                    maxLength={2000}
                    placeholder={
                      mode === "Reader"
                        ? "Paste https://… and ask about the page"
                        : mode === "Compare"
                          ? "Paste two URLs or enter two topics…"
                          : result && !result.demo
                            ? "Ask a follow-up question…"
                            : "Ask anything or paste a website URL…"
                    }
                    value={q}
                    onChange={(e) => Q(e.target.value)}
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        !e.shiftKey &&
                        !e.nativeEvent.isComposing
                      ) {
                        e.preventDefault();
                        run();
                      }
                    }}
                  />
                  <div className="flex gap-1 items-center">
                    <button className="active" onClick={() => D("Search mode")}>
                      <Icon />
                      {mode}
                      <ChevronDown size={14} />
                    </button>
                    <button
                      type="button"
                      title="Search filters"
                      aria-label="Search filters"
                      onClick={() => D("Search filters")}
                    >
                      <SlidersHorizontal />
                      <span className="wide">Filters</span>
                    </button>
                    <button
                      type="button"
                      title="Attach resume"
                      aria-label="Attach resume"
                      onClick={() => choose("Jobs")}
                    >
                      <Paperclip />
                    </button>
                    <div className="grow" />
                    <button
                      className={busy ? "send running" : "send"}
                      aria-label={busy ? "Stop" : "Search"}
                      onClick={() =>
                        busy
                          ? abort.current?.abort()
                          : q.trim()
                            ? run()
                            : input.current?.focus()
                      }
                    >
                      {busy ? <Square /> : <ArrowUp />}
                    </button>
                  </div>
                </div>
              </div>
              {home && (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 cards">
                    {cards.map(([name, desc, c]: string[]) => {
                      let C = modes[name];
                      return (
                        <button
                          type="button"
                          key={name}
                          className={mode === name ? "selected" : ""}
                          aria-pressed={mode === name}
                          onPointerMove={(e) => {
                            let b = e.currentTarget.getBoundingClientRect();
                            e.currentTarget.style.setProperty(
                              "--px",
                              ((e.clientX - b.left) / b.width) * 100 + "%",
                            );
                            e.currentTarget.style.setProperty(
                              "--tilt",
                              ((e.clientX - b.left) / b.width - 0.5) * 7 +
                                "deg",
                            );
                          }}
                          style={{ "--accent": c } as React.CSSProperties}
                          onClick={() => choose(name)}
                        >
                          <span>
                            <C />
                          </span>
                          <ArrowUpRight />
                          <strong>
                            {name === "Reader"
                              ? "Read website"
                              : name === "Extract"
                                ? "Extract data"
                                : name}
                          </strong>
                          <small>{desc}</small>
                        </button>
                      );
                    })}
                  </div>
                  <div className="bottom">
                    <div>
                      <h3>
                        <Sparkles />
                        Try a search
                      </h3>
                      {ideas.map((x, i) => (
                        <button
                          key={x}
                          onClick={() => {
                            B(i === 1 ? "Compare" : "Auto");
                            Q(x);
                            input.current?.focus();
                          }}
                        >
                          {x}
                          <ArrowUpRight />
                        </button>
                      ))}
                    </div>
                    <div className="sample">
                      <Globe />
                      <h3>Explore a sample</h3>
                      <p>AI internships in Tamil Nadu</p>
                      <button
                        onClick={() =>
                          run("AI internships in Tamil Nadu", true, "Jobs")
                        }
                      >
                        View sample <ArrowUpRight />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>
          </>
        ) : (
          <section key={view} className="wrap panel">
            <h2>{view}</h2>
            {view === "Usage" ? (
              <>
                <p>
                  {history.length} saved searches ·{" "}
                  {history.reduce((n: number, x: any) => n + x.calls, 0)} API
                  calls in saved runs
                </p>
                <p>{list.watch.length} monitors</p>
              </>
            ) : view === "Monitors" ? (
              <>
                <p>
                  Check a public page hourly while the server runs. Optionally
                  track only lines containing a keyword.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    let f = e.currentTarget;
                    change(Object.fromEntries(new FormData(f))).then(() =>
                      f.reset(),
                    );
                  }}
                >
                  <input
                    name="url"
                    type="url"
                    required
                    placeholder="https://example.org"
                  />
                  <input name="term" placeholder="Keyword (optional)" />
                  <button className="primary">Add monitor</button>
                </form>
                {list.watch.map((w: any) => (
                  <div key={w.id} className="line">
                    <div className="grow">
                      {w.url}
                      <small>
                        {w.status} · {w.term} ·{" "}
                        {new Date(w.checked * 1000).toLocaleString()}
                      </small>
                    </div>
                    {w.status === "Changed" && (
                      <button onClick={() => change({ id: w.id, ack: true })}>
                        Dismiss
                      </button>
                    )}
                    <button
                      type="button"
                      title="Remove monitor"
                      aria-label="Remove monitor"
                      onClick={() => change({ id: w.id, watch: true })}
                    >
                      <Trash2 />
                    </button>
                  </div>
                ))}
              </>
            ) : (
              <>
                {view === "Collections" && (
                  <select value={group} onChange={(e) => K(e.target.value)}>
                    <option value="">All collections</option>
                    {Array.from(
                      new Set<string>(
                        history.map((x: any) => x.collection).filter(Boolean),
                      ),
                    ).map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                )}
                {records(
                  history.filter(
                    (x: any) =>
                      view === "History" ||
                      (x.collection && (!group || x.collection === group)),
                  ),
                )}
                {!history.some(
                  (x: any) => view === "History" || x.collection,
                ) && (
                  <p>
                    No research here yet. Open a search and use Save to organize
                    it.
                  </p>
                )}
              </>
            )}
          </section>
        )}
      </main>
      <dialog ref={dialog} onCancel={() => D("")} aria-label={modal}>
        <div className="flex items-center justify-between">
          <h3>{modal}</h3>
          <button aria-label="Close" onClick={() => D("")}>
            <X />
          </button>
        </div>
        {modal === "Commands" && (
          <>
            <input
              autoFocus
              placeholder="Find command"
              value={find}
              onChange={(e) => I(e.target.value)}
            />
            {[
              "Search",
              "History",
              "Collections",
              "Monitors",
              "Usage",
              ...Object.keys(modes),
            ]
              .filter((x) => x.toLowerCase().includes(find.toLowerCase()))
              .map((x) => (
                <button
                  key={x}
                  onClick={() => {
                    if (modes[x]) {
                      nav("Search");
                      choose(x);
                    } else nav(x);
                  }}
                >
                  {x}
                </button>
              ))}
          </>
        )}
        {modal === "Search mode" &&
          Object.entries(modes).map(([m, C]: any) => (
            <button key={m} onClick={() => choose(m)}>
              <C />
              {m}
              {mode === m && <Check />}
            </button>
          ))}
        {modal === "Source" && doc && (
          <>
            <h2>{doc.title}</h2>
            {doc.url && (
              <a href={doc.url} target="_blank" rel="noreferrer">
                {doc.url} ↗
              </a>
            )}
            {result.claims
              .filter((c: any) => c.source === src + 1)
              .map((c: any, i: number) => (
                <blockquote key={i}>{c.evidence}</blockquote>
              ))}
            <pre>{doc.text}</pre>
          </>
        )}
        {modal === "Settings" && (
          <>
            <p>
              {providers.issue && <strong>{providers.issue}</strong>}
              <br />
              Gemini · {me.ai ? "Configured" : "Key missing"}
              <br />
              Firecrawl · {me.web ? "Configured" : "Key missing"}
            </p>
            <p>
              Without keys, search uses Wikipedia and displays original
              excerpts. Paste a URL to read a public page. Set API keys in .env
              for AI answers and full web search.
            </p>
            <label>
              Preferred model
              <select
                value={opts.preferred}
                onChange={(e) => O({ ...opts, preferred: e.target.value })}
              >
                <option value="">Environment default</option>
                {providers.models.map((m: string) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            {["Gemini", "Firecrawl"].map((k) => (
              <small key={k}>
                {k} ·{" "}
                {providers[k]?.last
                  ? "Last attempt " +
                    providers[k].last.result +
                    " · " +
                    providers[k].last.ms +
                    " ms"
                  : "No requests recorded"}
              </small>
            ))}
            <button onClick={() => T(!dark)}>Toggle theme</button>
            <button onClick={() => D("Search filters")}>
              Language and filters
            </button>
          </>
        )}
        {modal === "Search filters" && (
          <>
            <label>
              Sources per search
              <select
                value={opts.limit}
                onChange={(e) => O({ ...opts, limit: +e.target.value })}
              >
                {[3, 4, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              Answer language · Gemini
              <select
                value={opts.lang}
                onChange={(e) => O({ ...opts, lang: e.target.value })}
              >
                {["English", "Tamil", "Hindi"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Domain · Firecrawl
              <input
                placeholder="example.org"
                value={opts.domain}
                onChange={(e) => O({ ...opts, domain: e.target.value })}
              />
            </label>
            <label>
              Published · Firecrawl
              <select
                value={opts.days}
                onChange={(e) => O({ ...opts, days: +e.target.value })}
              >
                <option value="0">Any time</option>
                {[1, 7, 30, 365].map((n) => (
                  <option value={n} key={n}>
                    Past {n} days
                  </option>
                ))}
              </select>
            </label>
            <button className="primary" onClick={() => D("")}>
              Done
            </button>
          </>
        )}
        {modal === "Resume" && (
          <>
            <p>
              Upload a text PDF or paste skills. Matching runs locally on the
              server. The Table tab shows matching and missing skills.
            </p>
            <input
              type="file"
              accept=".pdf"
              onChange={(e) => {
                let f = e.target.files?.[0];
                if (f) api("pdf", f).then(P).catch(warn);
              }}
            />
            <textarea
              rows={5}
              value={resume}
              placeholder="Python, SQL, FastAPI…"
              onChange={(e) => P(e.target.value)}
            />
            <button
              className="primary"
              onClick={() => {
                D("");
                Q("Paid AI internships in Chennai");
                input.current?.focus();
              }}
            >
              Use for job search
            </button>
            <button
              onClick={() => run("AI internships in Tamil Nadu", true, "Jobs")}
            >
              Match sample jobs
            </button>
          </>
        )}
        {modal === "Schema" && (
          <>
            <p>Use unique field names and choose their types.</p>
            {fields.map(([k, v], i) => (
              <div className="flex gap-1" key={i}>
                <input
                  aria-label="Field"
                  value={k}
                  onChange={(e) =>
                    J(fields.map((f, j) => (i === j ? [e.target.value, v] : f)))
                  }
                />
                <select
                  value={v}
                  onChange={(e) =>
                    J(fields.map((f, j) => (i === j ? [k, e.target.value] : f)))
                  }
                >
                  {["text", "number", "list", "boolean"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <button
                  type="button"
                  title="Remove field"
                  aria-label="Remove field"
                  onClick={() => J(fields.filter((_, j) => j !== i))}
                >
                  <X />
                </button>
              </div>
            ))}
            <button onClick={() => J([...fields, ["", "text"]])}>
              Add field
            </button>
            <button
              className="primary"
              disabled={
                !fields.length ||
                new Set(fields.map((f) => f[0])).size !== fields.length ||
                fields.some(([k]) => !k)
              }
              onClick={() => D("")}
            >
              Apply schema
            </button>
          </>
        )}
        {modal === "Save" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              change({
                id: result.id,
                collection: new FormData(e.currentTarget).get("collection"),
              });
              D("");
            }}
          >
            <input
              required
              name="collection"
              defaultValue={saved || "Favorites"}
            />
            <button className="primary">Save to collection</button>
          </form>
        )}
        {modal === "Export" &&
          ["JSON", "CSV", "Excel", "Markdown", "PDF"].map((x) => (
            <button
              key={x}
              onClick={() => {
                D("");
                setTimeout(() => download(x), 100);
              }}
            >
              {x === "PDF" ? "Print / Save as PDF" : x}
            </button>
          ))}
        {modal === "Account" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              api("auth", {
                ...Object.fromEntries(new FormData(e.currentTarget)),
                action: (e.nativeEvent as SubmitEvent).submitter?.textContent,
              })
                .then(() => location.reload())
                .catch((e) => I(e.message));
            }}
          >
            {me.name === "Guest" ? (
              <>
                <input name="name" required placeholder="Username" />
                <input
                  type="password"
                  name="password"
                  required
                  minLength={8}
                  placeholder="Password · 8+ characters"
                />
                <button className="primary">Login</button>
                <button>Register</button>
              </>
            ) : (
              <button>Logout</button>
            )}
            {find}
          </form>
        )}
        {toast && <p>{toast}</p>}
      </dialog>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
