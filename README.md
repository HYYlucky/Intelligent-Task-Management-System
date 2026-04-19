# Intelligent Task Management System
 
 **✨*AI/LLM Developer Track (Option D):*** **Above the core CRUD capabilities of the task management system, the focus is on demonstrating task understanding, organization and assistance execution driven by language models.**
 

## 🧩Project implementation phase (aligned with `docs/specs/`)
- Phase 1：Infrastructure and Domain Modeling
- Phase 2：Back-end core task system (Task CRUD + filtering/sorting/paging)
- Phase 3：AI/LLM capabilities (natural language creation, metadata suggestion, task decomposition, summary, semantic retrieval/similar tasks)
- Phase 4：Front-end workbench MVP (Dashboard + Workbench + AI interaction panel, for demonstration)
- Phase 5：Docker project deployment
 

## 📋Overall technology stack
- Monorepo structure
  - `frontend/`, `backend/`, `docs/`, `.env`

- Frontend scaffold
  - SKILL: ui-ux-pro-max-skill 
  - React + TypeScript + Vite
  - Tailwind CSS
  - Basic layout, routing, and theme token draft

- Backend (FastAPI) scaffold
  - Unified API prefix (default: `/api`)
  - Unified error response format

- Data layer scaffold
  - PostSQL + SQLAlchemy + Alembic initialized

- Deployment
   - Docker

 
## 🤖Effect demonstration
This project has implemented the following capabilities (which can be demonstrated directly) centered around "building intelligent functions using AI/ML/LLM":
### 📌1) Intelligent task generation (creation of natural language tasks)
![fig1](imgs\Main_interface.png)
Please input natural language, for example:
> “Remind me to buy groceries tomorrow at 4pm,high priority”
 
The system will parse and structure the extraction (via `POST /api/ai/parse-task`):
- Title
- Description
- Due date
- Priority
- Tags
- Category

### 📌2) Intelligent task organization (automatic suggestions)
![fig2](imgs\Intelligent_AI_assistant_interface2.png) 

Based on the task content, automatically provide (POST /api/ai/suggest-metadata):
- Tag suggestions (tags)
- Priority recommendations (priority)
- Task classification (category)
- Brief recommendation reasons (reason)

### 📌3) Artificial intelligence assistance function
![fig3](imgs\Creation_and_Semantic_Search_Interface.png)
![fig4](imgs\Intelligent_AI_assistant_interface.png)

This project has been implemented and provides an entry point on the front end:
- Task decomposition: Divide complex tasks into 3 to 7 sub-tasks (`POST /api/ai/breakdown`)
- Task summary: Generate today's / this week's task summary (`POST /api/ai/summarize`)
- Similar task detection:
- Semantic search (`POST /api/tasks/semantic-search`, supports embedding, falls back to keyword search when unavailable)

### 📌4) CRUD related
![fig4](imgs\Task_Details_Interface.png)
![fig4](imgs\Display_and_Search_Interface.png)


## 🚀Quick Start
### 1) Configure environment variables
- Copy `.env.example` to `.env` and fill in your configuration (especially `LLM_API_KEY`).
- When the backend starts, it will preferentially read the `.env` file in the root directory of the repository.

### 2) Start the backend (local)
```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Health check-up：
```text
GET http://localhost:8000/health
```

### 3) Database Migration (Alembic)
```powershell
cd backend
alembic upgrade head
```

### 4) Start the front end (local)
```powershell
cd frontend
npm install
npm run dev
```

The default setting at the front end：`http://localhost:5173`

### 5) Docker One-Click Startup (Minimum Viable Product)
```powershell
docker compose up -d --build

cd backend
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- Backend：`http://localhost:8000/health`
- Frontend：`http://localhost:5173`

---



## 🔍Project Directory Structure (Overview)
```text
./
├── backend/                 # FastAPI backend (task system + AI/LLM orchestration)
│   ├── app/
│   │   ├── api/             # Route aggregation and API layer (/api/tasks, /api/ai, etc.)
│   │   ├── ai/              # LLM provider abstractions and implementations (mock / OpenAI-compatible)
│   │   ├── core/            # Core modules such as configuration and error handling
│   │   ├── db/              # Database session management / initialization
│   │   ├── models/          # ORM models (tasks/tags/subtasks/ai_call_logs/task_embeddings)
│   │   ├── repositories/    # Data access layer (Repository)
│   │   ├── schemas/         # Pydantic schemas (request/response DTOs)
│   │   └── services/        # Domain service layer (TaskService / AIService / SemanticSearchService)
│   ├── alembic/             # Database migrations (including AI log/vector tables in Phase 3)
│   └── tests/               # Tests (mainly integration tests in Phase 5)
├── frontend/                # React + TypeScript frontend (workspace MVP + AI UX)
│   └── src/
│       ├── pages/           # Pages: Home / Tasks / AI
│       ├── features/        # Business features: tasks / ai
│       ├── components/      # Component library (including UI/interaction wrappers)
│       ├── lib/             # API client, utility functions, etc.
│       └── app/             # Routing, global layout, etc.
├── docs/
│   ├── Overview.md          # Overview: goals, scope, architecture, demo flow
│   └── specs/               # Phase-based specifications (Phase 1~5)
├── .env.example             # Example environment variables (recommended to copy as .env)
└── docker-compose.yml       # One-command MVP startup: db + backend + frontend
```

