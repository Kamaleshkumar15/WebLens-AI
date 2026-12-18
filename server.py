import json, sqlite3, time, secrets, hashlib, io, os, logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, HTTPException, Response, Depends
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from apscheduler.schedulers.background import BackgroundScheduler
from engine import Query, agent, read, G, F
import httpx

db = os.getenv("WEBLENS_DB", "workspace.db")


def sql(query, *a):
    with sqlite3.connect(db, timeout=10) as c:
        c.row_factory = sqlite3.Row
        r = c.execute(query, a)
        return [dict(x) for x in r] if r.description else r.lastrowid


for table in [
    "users(name text primary key,salt text,pw text)",
    "sessions(token text primary key,name text,expires real)",
    "runs(id integer primary key,name text,q text,data text,collection text,created real,calls int)",
    "watch(id integer primary key,name text,url text,term text,digest text,status text,checked real)",
]:
    sql("create table if not exists " + table)


def check(w):
    try:
        t = read(w["url"])["text"]
        if w["term"]:
            t = "\n".join(x for x in t.splitlines() if w["term"].lower() in x.lower())
        h = hashlib.sha256(t.encode()).hexdigest()
        status = (
            "Changed"
            if w["digest"] and h != w["digest"]
            else ("Changed" if w["status"] == "Changed" else "Watching")
        )
    except Exception:
        h = w["digest"]
        status = "Read failed"
    sql(
        "update watch set status=?,digest=?,checked=? where id=? and name=?",
        status,
        h,
        time.time(),
        w["id"],
        w["name"],
    )


def poll():
    for w in sql("select * from watch"):
        check(w)


@asynccontextmanager
async def lifespan(app):
    timer = BackgroundScheduler()
    timer.add_job(poll, "interval", minutes=60)
    timer.start()
    yield
    timer.shutdown(wait=False)


app = FastAPI(lifespan=lifespan)


from providers import status, MODELS, MODEL, ProviderError
from fastapi.responses import FileResponse
from pathlib import Path


@app.get("/health")
@app.get("/api/health")
def health():
    return dict(
        status="healthy",
        application="WebLens AI",
        version="2.0",
        model=MODEL,
        gemini_configured=bool(G),
        firecrawl_configured=bool(F),
        configuration_warning=status()["issue"],
    )


@app.get("/v1/models")
@app.get("/api/models")
def models():
    return dict(
        object="list",
        data=[dict(id=m, object="model", owned_by="google") for m in MODELS],
    )


@app.get("/api/providers/status")
def provider_status():
    return status()


@app.get("/favicon.ico", include_in_schema=False)
def icon():
    return FileResponse(
        Path(__file__).parent / "dist/icon192.png", media_type="image/png"
    )


@app.get("/api/analytics")
def analytics(req:Request):
    user=identity(req)
    return sql(
        "select count(*) as searches,coalesce(sum(calls),0) as calls from runs where name=?",
        user,
    )[0]


@app.middleware("http")
async def guard(req: Request, call_next):
    if req.method != "GET" and req.headers.get("x-weblens") != "1":
        return Response(status_code=403)
    r = await call_next(req)
    if req.url.path.startswith("/api"):
        r.headers["Cache-Control"] = "no-store"
    return r


def identity(req: Request):
    x = sql(
        "select name from sessions where token=? and expires>?",
        req.cookies.get("sid"),
        time.time(),
    )
    if not x:
        raise HTTPException(401, "Session expired. Reload the page.")
    return x[0]["name"]


def session(resp, name):
    key = secrets.token_hex(32)
    sql("insert into sessions values(?,?,?)", key, name, time.time() + 604800)
    resp.set_cookie(
        "sid",
        key,
        httponly=True,
        samesite="strict",
        max_age=604800,
        secure=os.getenv("HTTPS") == "1",
    )


@app.get("/api/me")
def me(req: Request, resp: Response):
    try:
        name = identity(req)
    except HTTPException:
        name = "~" + secrets.token_hex(16)
        session(resp, name)
    return dict(
        name=name if not name.startswith("~") else "Guest", ai=bool(G), web=bool(F)
    )


@app.post("/api/auth")
def auth(body: dict, resp: Response, req: Request, user=Depends(identity)):
    name = body.get("name", "").strip().lower()
    password = body.get("password", "")
    if body.get("action") not in ("Login", "Register", "Logout"):
        raise HTTPException(400, "Invalid action")
    if body["action"] != "Logout":
        if not name.isalnum() or len(name) > 40 or len(password) < 8:
            raise HTTPException(
                400,
                "Use letters or digits for your username and at least 8 password characters.",
            )
        found = sql("select * from users where name=?", name)
        salt = found[0]["salt"] if found else secrets.token_hex(16)
        pw = hashlib.scrypt(
            password.encode(), salt=salt.encode(), n=16384, r=8, p=1
        ).hex()
        if body["action"] == "Register":
            if found:
                raise HTTPException(409, "Name taken")
            sql("insert into users values(?,?,?)", name, salt, pw)
            if user.startswith("~"):
                for table in ("watch", "runs"):
                    sql("update " + table + " set name=? where name=?", name, user)
        elif not found or not secrets.compare_digest(found[0]["pw"], pw):
            raise HTTPException(403, "Incorrect credentials")
        session(resp, name)
    else:
        session(resp, "~" + secrets.token_hex(16))
    sql("delete from sessions where token=?", req.cookies.get("sid"))
    return True


@app.get("/api/list")
def listing(user=Depends(identity)):
    return dict(
        history=sql(
            "select id,q,collection,created,calls from runs where name=? order by id desc",
            user,
        ),
        watch=sql("select * from watch where name=?", user),
    )


def get_run(id, user):
    r = sql("select data from runs where name=? and id=?", user, id)
    if not r:
        raise HTTPException(404, "Research not found")
    return dict(json.loads(r[0]["data"]), id=id)


@app.get("/api/run/{id}")
def get(id: int, user=Depends(identity)):
    return get_run(id, user)


@app.post("/api/change")
def change(b: dict, user=Depends(identity)):
    id = b.get("id")
    if "url" in b:
        if len(sql("select id from watch where name=?", user)) >= 10:
            raise HTTPException(400, "Maximum 10 monitors")
        id = sql(
            "insert into watch values(NULL,?,?,?,'','Pending',0)",
            user,
            b["url"],
            b.get("term", ""),
        )
        check(sql("select * from watch where id=?", id)[0])
    elif "collection" in b:
        sql(
            "update runs set collection=? where name=? and id=?",
            b["collection"],
            user,
            id,
        )
    elif b.get("ack"):
        sql("update watch set status='Watching' where name=? and id=?", user, id)
    else:
        sql(
            "delete from "
            + ("watch" if b.get("watch") else "runs")
            + " where name=? and id=?",
            user,
            id,
        )
    return True


@app.post("/api/pdf")
async def pdf(req: Request, user=Depends(identity)):
    from pypdf import PdfReader

    data = await req.body()
    if len(data) > 3000000:
        raise HTTPException(400, "PDF limit is 3 MB")
    try:
        return " ".join(
            p.extract_text() for p in PdfReader(io.BytesIO(data)).pages[:6]
        )[:16000]
    except Exception:
        raise HTTPException(400, "Cannot extract text from PDF")


@app.get("/api/excel/{id}")
def excel(id: int, user=Depends(identity)):
    import openpyxl

    book = openpyxl.Workbook()
    ws = book.active
    rows = get_run(id, user)["rows"]
    keys = list(dict.fromkeys(k for r in rows for k in r))
    ws.append(keys)
    for r in rows:
        ws.append([str(r.get(k) or "") if r.get(k) != 0 else 0 for k in keys])
        for cell in ws[ws.max_row]:
            cell.data_type = "s" if isinstance(cell.value, str) else "n"
    f = io.BytesIO()
    book.save(f)
    return Response(
        f.getvalue(),
        headers={"Content-Disposition": "attachment; filename=research.xlsx"},
    )


@app.post("/api/search")
def run(p: Query, user=Depends(identity)):
    old = get_run(p.previous, user) if p.previous else {}

    start = time.monotonic()

    def stream():
        def event(k, v):
            return "data: " + json.dumps({k: v}) + "\n\n"

        try:
            yield event("step", "Planning research")
            steps = {
                "planner": "Collecting sources",
                "retrieve": "Reading pages",
                "reader": "Checking additional queries",
                "deepen": "Reviewing sources",
                "evaluate": "Preparing answer",
                "extract": "Organizing records",
                "match": "Checking citations",
            }
            sent = False
            for channel, update in agent.stream(
                dict(p=p, old=old), stream_mode=["updates", "custom"]
            ):
                if channel == "custom":
                    if "progress" in update:
                        yield event("step", update["progress"])
                        continue
                    sent = True
                    yield event("claim", update)
                    continue
                k, s = next(iter(update.items()))
                if k in steps:
                    yield event("step", steps[k])
            result = {
                key: s[key]
                for key in (
                    "docs",
                    "claims",
                    "rows",
                    "warnings",
                    "calls",
                    "route",
                    "follow",
                )
                if key in s
            }
            result.update(
                elapsed=round(time.monotonic() - start, 2),
                model=s.get("used_model"),
                q=p.q,
                demo=p.demo,
                mode=p.mode,
            )
            for c in [] if sent else s["claims"]:
                yield event("claim", c)
            result["id"] = sql(
                "insert into runs values(NULL,?,?,?,'',?,?)",
                user,
                p.q,
                json.dumps(result),
                time.time(),
                s["calls"],
            )
            yield event("result", result)
        except ProviderError as e:
            yield event("error", str(e))
        except httpx.HTTPStatusError as e:
            yield event(
                "error",
                f"{e.request.url.host} returned {e.response.status_code}. Check API access and quota.",
            )
        except Exception as e:
            logging.warning("Research failed: %s", type(e).__name__)
            yield event(
                "error",
                str(e)
                if type(e) == ValueError
                else "Retrieval or extraction failed. Check connection, keys and schema, or try another query.",
            )

    return StreamingResponse(
        stream(), media_type="text/event-stream", headers={"X-Accel-Buffering": "no"}
    )


app.mount("/", StaticFiles(directory=Path(__file__).parent / "dist", html=True))
