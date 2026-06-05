# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Web portal for genomic analysis using the EVO2 7B foundation model from Arc Institute. Three main features:

1. **Variant Pathogenicity Prediction**: Fetches reference sequences from UCSC, scores SNVs with EVO2, compares with ClinVar annotations.
2. **Phage Genome Generation**: Full pipeline for generating bacteriophage genomes — Celery workers run EVO2 inference, multi-stage filtering (quality/tropism/diversity), GenBank export, BLAST integration.
3. **Educational Tutorials**: Bilingual (English/Korean) tutorials with 10 pre-configured examples covering variant scoring, sequence generation, annotation, and design.

## Project Structure

```
/var/www/evo2/
├── backend/                    # FastAPI (port 5536)
│   ├── main.py                 # App entry with lifespan (model loading)
│   ├── config.py               # Pydantic settings (.env support)
│   ├── database.py             # SQLite via aiosqlite (WAL mode)
│   ├── schema.sql              # Full schema (10 tables)
│   ├── celery_app.py           # Celery config (Redis broker, 2 queues)
│   ├── populate_prompts.py     # Seeds 10 tutorial examples
│   ├── models/
│   │   ├── evo2_model.py       # Singleton EVO2 wrapper (auto-mock fallback)
│   │   └── variant_scorer.py   # Pathogenicity scoring logic
│   ├── workers/
│   │   ├── generation_worker.py  # Celery: phage generation tasks
│   │   └── annotation_worker.py  # Celery: gene annotation tasks
│   ├── services/
│   │   ├── ucsc_service.py       # UCSC genome API (hg38)
│   │   ├── clinvar_service.py    # NCBI ClinVar (rate-limited)
│   │   ├── auth_service.py       # Auth service layer
│   │   ├── generation/           # Phage genome generation + prompt building
│   │   ├── filtering/            # Multi-stage filters (quality, tropism, diversity, ORF prediction)
│   │   ├── metrics/              # Sequence quality scoring
│   │   ├── export/               # GenBank format export
│   │   └── external/             # BLAST integration
│   └── routers/
│       ├── auth.py               # JWT auth (get_current_user, get_optional_user)
│       ├── generation.py         # Sequence generation + SSE streaming
│       ├── phage.py              # Phage generation pipeline
│       ├── phage_annotations.py  # Gene annotations
│       ├── projects.py           # User project CRUD
│       ├── sequences.py          # Saved sequences CRUD
│       ├── tutorials.py          # Tutorial/examples API
│       ├── variants.py           # Variant CRUD
│       ├── predictions.py        # Prediction jobs
│       └── genes.py              # Gene search + ClinVar lookup
│
├── frontend/                   # Next.js 14 App Router (port 3005)
│   ├── next.config.mjs         # API rewrites to :5536, TS/ESLint errors ignored
│   ├── src/app/
│   │   ├── generate/           # Sequence generation (supports ?project_id=X)
│   │   ├── analysis/           # Sequence analysis tools
│   │   ├── visualize/          # Genome visualization
│   │   ├── examples/           # Tutorial browser
│   │   ├── projects/           # Project management + [id] detail
│   │   ├── phage-designer/     # Full phage design workflow (new, [id]/generate, [id]/results)
│   │   ├── phage-tutorial/     # Educational phage tutorial
│   │   ├── phage-demo/         # Phage demo interface
│   │   ├── variants/           # Variant prediction
│   │   ├── genes/              # Gene browser
│   │   ├── jobs/               # Prediction jobs dashboard
│   │   ├── tutorial/           # BRCA1 variant tutorial
│   │   └── api/phage/generate/ # Client-side simulation endpoint
│   ├── src/lib/
│   │   ├── api.ts              # Axios client with JWT interceptors
│   │   └── auth.ts             # Token storage
│   └── src/components/
│       ├── phage/              # Genome viz, design interface, results
│       ├── analysis/           # Sequence infographic
│       ├── visualize/          # Circular genome map
│       └── ui/                 # shadcn/ui components
│
├── start_app.sh                # Service management (start/stop/status/logs)
└── nginx.conf                  # Reverse proxy config
```

## Architecture

### Backend Services Stack

- **FastAPI** app with EVO2 model loaded at startup via `lifespan` context manager
- **Celery** with Redis broker for background phage generation/annotation (queues: `generation`, `annotation`)
- **SQLite** with aiosqlite (WAL mode) — 10 tables (users, genes, variants, clinvar_cache, prediction_jobs, predictions, sequence_cache, prompts, projects, saved_sequences)
- Model auto-falls back to **mock mode** if CUDA unavailable

### Phage Generation Pipeline

1. Request → `routers/phage.py` or `routers/generation.py`
2. Celery task dispatched to `generation` queue → `workers/generation_worker.py`
3. `services/generation/phage_generator.py` builds prompts and runs EVO2 inference
4. Multi-stage filtering: quality (`quality_filters.py`) → tropism (`tropism_filters.py`) → diversity (`diversity_filters.py`)
5. ORF prediction (`orf_predictor.py`), scoring (`sequence_scorer.py`)
6. Optional GenBank export (`genbank_exporter.py`), BLAST comparison (`blast_service.py`)
7. Streaming progress via SSE at `POST /api/generate/stream`

### Variant Prediction Pipeline

1. Validate variant → create in DB → submit prediction job
2. Fetch 8KB reference window from UCSC (cached in `sequence_cache`)
3. Score ref + variant sequences with EVO2
4. Delta score threshold: `-0.0009178519` (BRCA1-derived ROC)
5. Confidence via std devs: loss-of-function=0.0015140239, functional=0.0009016589

### Frontend Architecture

- **Next.js 14 App Router** with `@tanstack/react-query` for data fetching and `zustand` for state
- API calls proxied to backend via `next.config.mjs` rewrites (no CORS issues in dev)
- Path alias: `@/*` → `./src/*`
- Pages support `?sequence_id=X` query params for cross-page navigation
- `react-markdown` for rendering tutorial content

### Data Isolation

All backend queries filter by `user_id` from JWT token. Projects cascade-delete their sequences.

## Development Commands

### Backend

```bash
cd /var/www/evo2/backend && source venv/bin/activate

# Start with auto-reload
python -m uvicorn main:app --reload --port 5536

# Start Celery workers (requires Redis)
celery -A celery_app worker --queues=generation --loglevel=info
celery -A celery_app worker --queues=annotation --loglevel=info

# Seed tutorial examples
python populate_prompts.py

# Debug logging
LOG_LEVEL=DEBUG python -m uvicorn main:app --reload --port 5536

# API docs
# http://localhost:5536/api/docs
```

### Frontend

```bash
cd /var/www/evo2/frontend

npm run dev          # Dev server (port 3000, use start_app.sh for 3005)
npm run build        # Production build
npm run start        # Production server
npm run lint         # ESLint
npx tsc --noEmit     # Type checking
```

### Service Management

```bash
./start_app.sh start    # Both backend + frontend
./start_app.sh stop     # Stop services
./start_app.sh status   # Check running state
./start_app.sh logs     # View logs

# Kill orphan frontend processes
fuser -k 3005/tcp
```

### Database

```bash
# Reset (recreated from schema.sql on next backend start)
rm backend/evo2_portal.db

# Query
sqlite3 backend/evo2_portal.db "SELECT * FROM variants LIMIT 5;"
```

## Configuration

### Backend `.env` (`/var/www/evo2/backend/.env`)

```env
SECRET_KEY=your-secret-key
REDIS_URL=redis://localhost:6379/0
EVO2_MODEL_NAME=evo2_7b
EVO2_DEVICE=cuda:0
PREDICTION_WINDOW_SIZE=8192
NCBI_API_KEY=optional-increases-rate-limit
NCBI_EMAIL=your-email@example.com
CORS_ORIGINS=http://localhost:3005,http://127.0.0.1:3005
```

### Ports

- Backend: **5536** | Frontend: **3005** (not 3000 — avoids conflicts) | Nginx: **80**

### Default Credentials

- `admin`/`q1` (admin), `bob`/`q1` (regular user) — defined in `schema.sql`

## Build Gotchas

- **TypeScript and ESLint errors are ignored in builds** (`next.config.mjs`: `ignoreBuildErrors: true`, `ignoreDuringBuilds: true`)
- `phage-designer/new` page: uses native `<select>`/`<option>` tags — do NOT replace with Radix Select sub-components
- `phage-tutorial` page: uses `Bug` icon from lucide-react (not `Virus`, which doesn't exist in the installed version)
- Both are `'use client'` pages — regressions will break the build
- `start_app.sh` can leave orphan processes on port 3005 — clean up with `fuser -k 3005/tcp`

## Nginx

- SSE streaming at `/api/generate/stream` has `proxy_buffering off` and 600s timeouts
- All `/api/` routes have 600s timeouts for long model inference
- Config installed via: `sudo ln -s /var/www/evo2/nginx.conf /etc/nginx/sites-enabled/evo2`

## Deployment

- Domain: `evo2.iotok.org`
- Reverse proxy at 192.168.219.157 → backend server at 192.168.219.45
- SSL terminated at reverse proxy
- EVO2 7B requires ~15GB+ VRAM (CUDA required)
- Celery workers require Redis running locally

## Bilingual Content

Tutorial content uses English/Korean parallel structure:
```tsx
<p><strong>English:</strong> Content here</p>
<p><strong>한국어:</strong> 한국어 내용</p>
```
Keep technical terms in English (EVO2, ΦX174, GC content).

## External Resources

- **UCSC Genome API**: https://api.genome.ucsc.edu/getData/sequence (hg38)
- **NCBI E-utilities**: https://eutils.ncbi.nlm.nih.gov/entrez/eutils/ (ClinVar)
- **FastAPI Docs**: http://localhost:5536/api/docs
- **Phage Paper**: King et al. (2025) "Generative design of novel bacteriophages with genome language models"
- **ΦX174 Reference**: NCBI NC_001422.1
