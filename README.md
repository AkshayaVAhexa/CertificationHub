# Maverick Certification Hub GenAI

Maverick Certification Hub GenAI is a full-stack hackathon application for certification drive orchestration. It combines a premium Next.js frontend with a Python FastAPI backend, SQLite-backed operational workflows, GenAI copilots, RAG-grounded guidance, certificate catalogs, voucher controls, analytics, and role-aware experiences for candidates and operations teams.

## What it does

- Supports the end-to-end certification lifecycle: registration, approval, result capture, voucher issuance, redemption, and completion-certificate upload.
- Provides a candidate-facing `Maverick` journey with registration, status tracking, next-step guidance, and certificate upload deadlines.
- Provides internal workspaces for `Approver`, `Coordinator`, and `Admin` personas with role-aware visibility.
- Uses GenAI for candidate assistance, operations copilot guidance, grounded policy answers, and review-first drafting.
- Includes a certificate catalog with links to official provider websites.
- Tracks MAP drive cadence, voucher quotas, ROI, and audit history.

## Tech stack

- Frontend: Next.js, TypeScript, Tailwind CSS
- Backend: FastAPI, SQLModel, Pydantic Settings
- Database: SQLite
- GenAI: OpenAI-compatible API integration, embeddings, document-grounded retrieval
- Charts/UI: Recharts, Lucide icons, custom premium UI components

## User roles

- `Maverick`: candidate experience for registration, status lookup, action tracking, and completion-certificate upload
- `Approver`: reviews and approves registrations
- `Coordinator`: manages drives, approvals, results, vouchers, and analytics
- `Admin`: full access across the platform

## Main experience areas

Public and candidate-facing:

- `/` - landing page
- `/login` - demo session login
- `/profile` - profile and role summary
- `/certificates` - certification catalog with official links
- `/register` - candidate registration flow
- `/action` - candidate next-step page after registration
- `/status` - candidate status lookup
- `/voucher/[token]` - voucher claim page

Internal operations:

- `/dashboard` - role-aware overview and guided steps
- `/drives` - drive management and MAP cadence
- `/approvals` - approval queue
- `/results` - result capture and recent outcomes
- `/vouchers` - voucher issuance and quota tracking
- `/analytics` - leadership reporting and ROI

## Project structure

```text
src/                 Next.js frontend
backend/app/         FastAPI app, routes, services, GenAI logic
backend/scripts/     Seed and document ingestion scripts
backend/data/        SQLite database, uploads, RAG index
prisma/              Legacy Prisma artifacts kept for compatibility/reference
```

## Local setup

### Prerequisites

- Node.js 20+ recommended
- Python 3.11+ recommended
- npm

### 1. Install frontend dependencies

```bash
npm install
```

### 2. Create and activate a Python virtual environment

Windows PowerShell:

```powershell
python -m venv backend/.myvenv
.\backend\.myvenv\Scripts\Activate.ps1
```

macOS/Linux:

```bash
python -m venv backend/.myvenv
source backend/.myvenv/bin/activate
```

### 3. Install backend dependencies

```bash
pip install -r backend/requirements.txt
```

### 4. Configure environment variables

Update `.env` in the project root. The app expects values such as:

```env
BACKEND_DATABASE_URL="sqlite:///./backend/data/maverick_genai.db"
VOUCHER_SECRET="replace-me"
API_BASE_URL="http://127.0.0.1:8000"
NEXT_PUBLIC_API_BASE_URL="http://127.0.0.1:8000"
LLM_PROVIDER_NAME="azure-openai"
LLM_API_KEY="replace-me"
LLM_API_BASE="https://<your-endpoint>/openai/v1/"
LLM_MODEL="gpt-5-mini"
EMBEDDING_MODEL="text-embedding-3-large"
```

If you use a real API key, treat `.env` as sensitive and rotate the key if it has been shared.

### 5. Start the backend

```bash
npm run backend:dev
```

The backend runs on `http://127.0.0.1:8000`.

### 6. Start the frontend

Open a second terminal and run:

```bash
npm run dev
```

The frontend runs on `http://localhost:3000`.

## Data and demo behavior

- On backend startup, the app creates database tables, seeds demo data, and ensures the default RAG index exists.
- Completion certificates are stored under `backend/data/completion-certificates`.
- The app includes seeded MAP drive data and certification records for demo purposes.

## Useful scripts

- `npm run dev` - start the Next.js app
- `npm run backend:dev` - start the FastAPI backend with reload
- `npm run backend:seed` - seed demo data explicitly
- `npm run backend:ingest` - ingest source documents into the retrieval index
- `npm run backend:health` - check backend health
- `npm run build` - production frontend build
- `npm run lint` - lint the codebase

## GenAI capabilities

- Candidate assistant for registration help, status guidance, and grounded answers
- Operations copilot for prioritization and next-best actions
- RAG over the BRD and ingested policy documents
- AI-assisted drafting for reviews, summaries, and communications

The LLM gateway is built to work with OpenAI-compatible providers and includes fallback behavior when no API key is configured.

## Current workflow rules

- Candidate exam windows are modeled as a 10-day range.
- Completion certificates must be uploaded within 90 days of submission.
- Voucher issuance is quota-controlled per certificate and drive.
- UI visibility is role-aware, with internal console modules hidden from `Maverick` users.

## Troubleshooting

- If the frontend cannot reach the backend, verify `API_BASE_URL` and `NEXT_PUBLIC_API_BASE_URL`.
- If the GenAI assistant fails, confirm `LLM_API_KEY`, `LLM_API_BASE`, `LLM_MODEL`, and provider compatibility.
- If you change the model provider, review the `.env` values and restart the backend.
- If uploads or local data behave unexpectedly, clear `backend/data` only if you are intentionally resetting the demo environment.

## Validation

Common validation commands:

```bash
npm run lint
python -m py_compile backend/app/genai/llm.py
python -m py_compile backend/app/models/domain.py
```

## Hackathon positioning

This project is designed to demonstrate:

- premium UI and guided workflows
- GenAI-first candidate and operations assistance
- end-to-end certification orchestration
- measurable operational and leadership visibility
- a clear path from MVP demo to enterprise-ready platform
