# 🔎 WebLens AI V2

### Autonomous Multi-Agent Web Intelligence Platform

**Search smarter. Research deeper. Discover reliable information from the live web.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Launch%20WebLens-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://weblens-ai.netlify.app/)
[![Backend](https://img.shields.io/badge/Backend-Render-7957D5?style=for-the-badge&logo=render)](https://weblens-ai.onrender.com/)
[![API Docs](https://img.shields.io/badge/API-Swagger-85EA2D?style=for-the-badge&logo=swagger)](https://weblens-ai.onrender.com/docs)

## 🌐 Live Demo

**Launch Application:** https://weblens-ai.netlify.app/

| Service | URL |
|---|---|
| Frontend | [WebLens AI — Netlify](https://weblens-ai.netlify.app/) |
| Backend | [FastAPI — Render](https://weblens-ai.onrender.com/) |
| API Documentation | [Swagger UI](https://weblens-ai.onrender.com/docs) |
| Health Check | [Backend Health](https://weblens-ai.onrender.com/health) |

---

## 📖 Overview

WebLens AI is an intelligent web research platform designed to search, read, analyze and synthesize information from live websites.

Unlike traditional chatbots that rely primarily on pretrained knowledge, WebLens AI integrates live web retrieval, autonomous tool selection, structured data extraction and AI-powered reasoning to deliver research-oriented answers with source citations.

The platform combines Google Gemini, Firecrawl, LangGraph, FastAPI and a modern React interface to provide an interactive AI research experience.

## ✨ Key Features

### Intelligent AI Research

- Autonomous multi-agent research workflow
- Live web search and website scraping
- AI-powered answer generation
- Deep research mode
- Website URL reader
- Multi-source information synthesis
- Interactive source citations
- Structured JSON extraction
- Website comparison
- Follow-up research questions
- AI model fallback and retry handling

### Advanced Productivity

- Search history
- Saved research collections
- Website monitoring
- Resume and job matching
- PDF, Excel, CSV and JSON exports
- AI provider monitoring
- Usage analytics
- User authentication

### Premium UI/UX

- Modern SaaS interface
- Responsive desktop and mobile layouts
- Interactive AI robot assistant
- Animated internet globe
- Glassmorphism and mesh gradients
- Dark and light themes
- Live research activity indicators
- Streaming response interface
- Skeleton loading animations
- Keyboard shortcuts
- Progressive Web App support

## 🛠️ Technology Stack

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite)
![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)
![Render](https://img.shields.io/badge/Render-000000?style=for-the-badge&logo=render)

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, CSS |
| Backend | Python, FastAPI, Uvicorn |
| AI Orchestration | LangGraph |
| Large Language Model | Google Gemini |
| Web Search | Firecrawl |
| Database | SQLite |
| Alternative Interface | Streamlit |
| Communication | REST API, Server-Sent Events |
| Frontend Hosting | Netlify |
| Backend Hosting | Render |
| Version Control | Git and GitHub |

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend - Netlify]
    B --> C[Netlify API Proxy]
    C --> D[FastAPI Backend - Render]
    D --> E[LangGraph Agent Supervisor]
    E --> F[Web Search Agent]
    E --> G[Website Reader Agent]
    E --> H[AI Research Agent]
    F --> I[Firecrawl API]
    G --> I
    H --> J[Google Gemini API]
    I --> K[Source Processing]
    J --> L[Answer Generation]
    K --> L
    L --> M[Citations and Structured Results]
    M --> D
    D --> B
    D <--> N[(SQLite Database)]
```

## 🤖 AI Research Workflow

1. The user submits a research question or website URL.
2. The agent supervisor analyzes the request.
3. The system selects appropriate search or website-reading tools.
4. Firecrawl retrieves relevant websites and Markdown content.
5. The research pipeline processes and organizes the retrieved information.
6. Gemini generates a synthesized answer when available.
7. Source citations are associated with research results.
8. Results are returned to the frontend.
9. Research history and collections can be stored in the database.

## 📁 Project Structure

```text
WebLens-AI/
├── public/
│   ├── _redirects
│   ├── icon192.png
│   ├── icon512.png
│   ├── manifest.webmanifest
│   └── sw.js
├── dist/
├── .streamlit/
├── main.tsx
├── visuals.tsx
├── style.css
├── globe.mjs
├── land.json
├── index.html
├── engine.py
├── providers.py
├── server.py
├── launch.py
├── streamlit_app.py
├── check_providers.py
├── test_engine.py
├── smoke.py
├── requirements.txt
├── package.json
├── package-lock.json
├── vite.config.js
├── tsconfig.json
├── netlify.toml
├── vercel.json
├── .env.example
├── .gitignore
├── Configure_Keys.bat
├── Check_Providers.bat
├── Start_React.bat
├── Start_WebLens.bat
└── README.md
```

## 🚀 Local Installation

### Prerequisites

- Python 3.11+
- Node.js 22 recommended
- npm
- Git
- Gemini API key
- Firecrawl API key

### Step 1: Clone the Repository

```bash
git clone https://github.com/Kamaleshkumar15/WebLens-AI.git
cd WebLens-AI
```

### Step 2: Create Python Virtual Environment

```powershell
py -3.11 -m venv .venv
```

Activate the environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

### Step 3: Install Backend Dependencies

```powershell
python -m pip install -r requirements.txt
```

### Step 4: Configure Environment Variables

Create a private `.env` file from `.env.example`.

```powershell
Copy-Item .env.example .env
```

Configure the following variables:

```env
GEMINI_API_KEY=your_gemini_api_key
FIRECRAWL_API_KEY=your_firecrawl_api_key
GEMINI_MODEL=gemini-3.5-flash
GEMINI_FALLBACKS=gemini-flash-latest,gemini-3.5-flash-lite
```

Obtain API credentials from:

- [Google AI Studio](https://aistudio.google.com/apikey)
- [Firecrawl](https://www.firecrawl.dev/)

Model availability and API quotas depend on your provider account.

Never commit your private `.env` file or real API credentials to GitHub.

### Step 5: Start Backend

```powershell
python -m uvicorn server:app --reload --port 8000
```

Backend URL:

http://127.0.0.1:8000

### Step 6: Start Frontend

Open another terminal:

```bash
npm ci
npm run dev
```

Frontend URL:

http://localhost:5173

### Step 7: Production Build

```bash
npm run build
```

The production frontend is generated inside the `dist` directory.

## 🖥️ Alternative Streamlit Interface

WebLens AI also provides a Python-based Streamlit interface.

```powershell
python -m streamlit run streamlit_app.py
```

Open:

http://localhost:8501

## ⚡ Windows Quick Start

The project includes convenient Windows batch scripts.

| Script | Purpose |
|---|---|
| Configure_Keys.bat | Configure API credentials |
| Start_React.bat | Launch React and FastAPI |
| Start_WebLens.bat | Launch Streamlit |
| Check_Providers.bat | Diagnose AI provider connectivity |

## 🔌 REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Application health |
| GET | `/api/health` | API health |
| GET | `/api/models` | Configured AI models |
| GET | `/v1/models` | Model information |
| GET | `/api/providers/status` | Provider monitoring |
| GET | `/api/analytics` | Usage analytics |
| GET | `/api/me` | Session information |
| POST | `/api/auth` | Authentication |
| GET | `/api/list` | Research history |
| GET | `/api/run/{id}` | Research result |
| POST | `/api/search` | AI research request |

Explore the complete API through [Swagger Documentation](https://weblens-ai.onrender.com/docs).

## ☁️ Cloud Deployment

### Frontend — Netlify

| Setting | Value |
|---|---|
| Framework | React + Vite |
| Branch | main |
| Build Command | npm run build |
| Publish Directory | dist |
| Node Version | 22 |

Netlify forwards API requests to the Render backend using redirect rules.

### Backend — Render

| Setting | Value |
|---|---|
| Runtime | Python |
| Branch | main |
| Build Command | pip install -r requirements.txt |
| Health Check | /health |

Start command:

```bash
python -m uvicorn server:app --host 0.0.0.0 --port $PORT
```

Private AI provider credentials are configured exclusively on the backend.

## 💡 Example Research Queries

- What are the latest developments in artificial intelligence?
- Find recent AI internship opportunities in Chennai.
- Compare React and Angular.
- Explain LangChain and LangGraph with examples.
- Analyze https://www.zoho.com/
- Extract website product information into structured JSON.
- Research emerging generative AI technologies.

## 🧪 Testing

Run the automated test suite:

```powershell
python -m unittest discover -v
```

Check AI provider connectivity:

```powershell
python check_providers.py
```

## 📊 Current Deployment Status

| Component | Status |
|---|---|
| React Frontend | Deployed |
| FastAPI Backend | Deployed |
| Netlify Hosting | Published |
| Render Hosting | Live |
| Frontend–Backend API Integration | Verified |
| Backend Health Check | Passed |
| Firecrawl Retrieval | Verified |
| Gemini Generation | Rate-limit issue under investigation |
| Production Streaming | Requires further validation |

## 🔒 Security and Reliability

- Backend-only API credentials
- Environment-based configuration
- Git secret protection
- Provider retry and fallback mechanisms
- Request timeout handling
- Website input validation
- Source-aware research processing

## ⚠️ Known Limitations

- Gemini API rate limits may temporarily prevent AI-generated answers.
- Long-running research requests may exceed hosting proxy timeouts.
- Free hosting instances may experience cold starts.
- SQLite data may not persist across cloud instance replacements.
- Production authentication, streaming and export functionality require further validation.

## 🗺️ Future Roadmap

- [ ] Resolve Gemini quota and streaming reliability issues
- [ ] PostgreSQL database integration
- [ ] Advanced research caching
- [ ] Production API rate limiting
- [ ] Local LLM integration using Ollama
- [ ] Additional AI model providers
- [ ] Advanced research reports
- [ ] Voice-based AI research
- [ ] Improved multilingual support
- [ ] Automated deployment testing
- [ ] Browser extension

## 🤝 Contributing

Contributions, suggestions and improvements are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Push your branch.
5. Submit a pull request.

## 👨‍💻 Developer

**Kamaleshkumar S**

- [GitHub](https://github.com/Kamaleshkumar15)
- [LinkedIn](https://linkedin.com/in/kamaleshkumar-s-8005412a3/)
- [Portfolio](https://portfolio2026-sigma-blond.vercel.app/)

## ⭐ Support

If you find this project useful, consider giving the repository a star.

---

**WebLens AI V2 — Explore the web with intelligent research.**

[🚀 Launch Live Application](https://weblens-ai.netlify.app/)
