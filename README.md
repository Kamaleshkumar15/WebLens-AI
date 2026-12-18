# WebLens AI 2.0 · Website Search Agent

## Windows quick start

1. Stop the old app with Ctrl+C. Extract the ZIP to a fresh, writable folder. Keep the old folder as a backup. Use Python 3.11 or 3.12 with the Windows py launcher.
2. Double-click Configure_Keys.bat. It opens the project .env in Notepad. Set a NEW Gemini key from https://aistudio.google.com/apikey and a DIFFERENT Firecrawl key from https://www.firecrawl.dev/. Keep gemini-3.5-flash as the primary model or select a model enabled for your account. Save and close. Blank keys are fine to try the offline sample. Never share .env. Revoke any key exposed in chat or logs.
3. Double-click Start_WebLens.bat for Streamlit at http://127.0.0.1:8501. Wait for dependency installation on first launch. Click View sample to check the offline workflow. Use Web Search for live research and Extract for a custom schema. Enter a full URL to read one page. Use the JSON tab to download records. Select Auto to let Gemini choose whether to search. Restart the terminal after configuration changes.
4. Optional Start_React.bat opens the compiled React/FastAPI app at http://127.0.0.1:8000. It includes accounts, resume PDF upload, history, collections, monitoring and Excel exports. Node is only needed to edit the frontend. Streamlit stores recent runs in session memory, separate from SQLite. To migrate existing React data, stop both servers, back up the original workspace.db and copy that database into the new folder before first launch. Never replace a database containing unsaved work.
5. Optional Check_Providers.bat runs paid or quota-consuming live requests for tool selection, Firecrawl Markdown and a combined cited answer. It prints status without keys. Sample mode and automated tests work without provider credentials.

## Changes and limits

- Both apps share engine.py and providers.py. Model selection is limited to GEMINI_MODEL and comma-separated GEMINI_FALLBACKS. A 404 can move to another configured Gemini model. Network errors and temporary 5xx failures trigger bounded backoff and fallback. 401, 403 and 429 stop automatic retries. Never retry a stream once a claim was emitted. Retries may consume credits. A persistent outage can still prevent generation.
- With a working search key and failed AI generation, clearly labeled raw excerpts remain available when possible. Firecrawl search requests 3–5 Markdown pages per query. Deep research can make up to three queries. A process-local cache reuses identical recent Firecrawl requests for 90 seconds. Pasted URLs use the public HTML reader. The sampled jobs are fictional.
- In React, /health and /api/health report local configuration. /v1/models and /api/models list configured candidates only. /favicon.ico serves the project icon. /api/providers/status shows the most recent provider attempt in this process. /api/analytics shows saved-run totals. HTTP 200 on the search stream indicates that the connection opened. Read the final result or error event to confirm completion.
- Set a new key if your credentials have been shared. Do not place the same key in both fields. The client blocks identical values. Avoid entering private data in queries. Model requests include the question and page excerpts. Inspect any generated claim and open the original link before relying on it.

## Manual setup and React details

If setup fails, open PowerShell in the extracted project directory and run the following commands. On macOS or Linux use python3.11 and .venv/bin/python instead. Copy .env.example to .env if needed.

~~~powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m streamlit run streamlit_app.py --server.address 127.0.0.1
~~~

## React workspace guide

- **No keys** gives Wikipedia introductory excerpts over the internet and public static HTML reading. Use a focused topic such as Quantum computing. General web search, job discovery and date or domain filters need Firecrawl. AI routing, synthesis, translation and custom extraction need Gemini. For full functionality use both keys.
- **Auto** chooses search, supplied URLs, prior evidence or a direct response. Direct responses have no web evidence. Use Web Search to require retrieval. A pasted URL takes priority. Deep Research plans up to three searches with 3–5 results requested per search. Fewer pages can be readable. The service keeps 24,000 characters per page and sends up to 6,000 per source to Gemini. Search filters apply to search requests, not pasted URLs.
- **Compare** accepts multiple full URLs separated by spaces. Table displays records as columns. **Extract** accepts custom field names and types. Missing values are null. The Jobs link field uses the retrieved source address. Check the posting for current status and application instructions.
- **Evidence** checks normalized quote presence in the linked text. It cannot establish factual truth or that every field follows from the quote. Select a citation to inspect the page. The Activity tab and streaming events show workflow progress. Stop disconnects the UI and may not cancel provider charges.
- **Memory** uses per-user SQLite history and the preceding saved turn for follow-ups. Reopen a search from History to continue. Choose New search for unrelated questions. Guest access depends on a 7-day cookie. Register before leaving to keep guest history. Signing into an existing account switches workspaces.
- **Resume** accepts text PDFs up to 3 MB, first six pages, or pasted skills. Matching counts exact skill substrings, with equal weight. Resume text stays on the local server for matching and is not stored in history. Matching results are saved. Queries and page text can go to external providers.
- **Monitors** checks up to ten URLs per user at startup of each monitor and hourly while the single server is running. A keyword restricts comparisons to matching lines. Open Monitors again to refresh status. Changes appear in the app only. It does not send email. Reader and monitors require direct public internet access. JavaScript-only, blocked, private and authenticated pages may fail.
- **Export** offers CSV, JSON and Excel for records, Markdown for answers, and browser Print to PDF for the current tab. PWA caches visited frontend assets after activation. API requests require a running backend.

## Development and tests

Use Node 22.12+ or 24, npm ci, npx tsc, then npm run build to replace dist. npm run dev proxies /api to port 8000. The globe uses projected Natural Earth land points from world-atlas. Regenerate with node globe.mjs. The robot uses CSS and pointer tracking.

Run python -m unittest -v inside the virtual environment. For browser tests install playwright, run python -m playwright install chromium, start python -m uvicorn server:app --port 8011 and run python smoke.py from another terminal. Chrome screenshots are saved locally. The Python tests use a temporary database. The browser tests create guest sample records.

This is a local application. Agent roles are functions in a shared graph, with scheduled monitoring in a separate worker. Local authentication, SQLite, a personal usage summary and previous-turn context replace the proposed cloud identity, vector database and administrator dashboard. Before public deployment add rate limits, account recovery, persistent storage, controlled outbound networking, file resource limits and production session management. Do not expose the development server publicly.

Validation covered a Linux build, Chromium desktop and mobile viewport smoke tests, local authentication, account isolation, sample matching, spreadsheet generation, blocked local URLs, mocked monitoring and mocked extraction. Recheck live services, Windows launch, mobile devices, Safari and Firefox on your target setup.
